<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StorefrontCheckoutTest extends TestCase
{
    use RefreshDatabase;

    public function test_homepage_shows_active_products_and_categories(): void
    {
        $category = Category::create(['name' => 'Men', 'slug' => 'men', 'is_active' => true]);
        Product::create([
            'category_id' => $category->id,
            'name' => 'Classic Shirt',
            'slug' => 'classic-shirt',
            'price' => 1200,
            'stock_quantity' => 5,
            'is_active' => true,
        ]);

        $this->get('/')
            ->assertOk()
            ->assertSee('Shop by category')
            ->assertSee('Classic Shirt')
            ->assertSee('Men');
    }

    public function test_cash_on_delivery_checkout_creates_order_and_reduces_stock(): void
    {
        $product = Product::create([
            'name' => 'Everyday Tee',
            'slug' => 'everyday-tee',
            'price' => 650,
            'stock_quantity' => 4,
            'is_active' => true,
        ]);

        $response = $this->post('/checkout', [
            'product_id' => $product->id,
            'quantity' => 2,
            'customer_name' => 'Test Customer',
            'phone' => '01700000000',
            'address' => 'House 10, Road 2, Dhaka',
            'district' => 'Dhaka',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('orders', [
            'customer_name' => 'Test Customer',
            'payment_method' => 'cod',
            'subtotal' => 1300,
            'delivery_fee' => 80,
            'total' => 1380,
            'status' => 'pending',
        ]);
        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'stock_quantity' => 2,
        ]);
        $this->assertDatabaseHas('inventory_movements', [
            'product_id' => $product->id,
            'movement_type' => 'sale',
            'quantity' => 2,
        ]);
        $this->assertSame(1, Order::count());
    }
}
