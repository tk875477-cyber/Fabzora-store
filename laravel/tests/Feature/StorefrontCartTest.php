<?php

namespace Tests\Feature;

use App\Models\InventoryMovement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StorefrontCartTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_add_multiple_products_and_place_one_cod_order(): void
    {
        $shirt = Product::create([
            'name' => 'Everyday Shirt', 'slug' => 'everyday-shirt',
            'price' => 700, 'stock_quantity' => 5, 'is_active' => true,
        ]);
        $trousers = Product::create([
            'name' => 'Classic Trousers', 'slug' => 'classic-trousers',
            'price' => 1200, 'sale_price' => 1000, 'stock_quantity' => 4, 'is_active' => true,
        ]);

        $this->post('/cart/add', ['product_id' => $shirt->id, 'quantity' => 2])->assertRedirect('/cart');
        $this->post('/cart/add', ['product_id' => $trousers->id, 'quantity' => 1])->assertRedirect('/cart');
        $this->get('/cart')->assertOk()->assertSee('Everyday Shirt')->assertSee('Classic Trousers');

        $this->post('/checkout', [
            'customer_name' => 'Cart Customer',
            'phone' => '01700000000',
            'address' => 'House 1, Dhaka',
            'district' => 'Dhaka',
        ])->assertSessionMissing('cart');

        $order = Order::firstOrFail();
        $this->assertSame(2400.0, (float) $order->subtotal);
        $this->assertSame(2480.0, (float) $order->total);
        $this->assertSame(2, OrderItem::where('order_id', $order->id)->count());
        $this->assertDatabaseHas('products', ['id' => $shirt->id, 'stock_quantity' => 3]);
        $this->assertDatabaseHas('products', ['id' => $trousers->id, 'stock_quantity' => 3]);
        $this->assertSame(2, InventoryMovement::where('reference_id', $order->id)->where('movement_type', 'sale')->count());
    }

    public function test_cart_rejects_quantity_above_available_stock(): void
    {
        $product = Product::create([
            'name' => 'Limited Shirt', 'slug' => 'limited-shirt',
            'price' => 500, 'stock_quantity' => 1, 'is_active' => true,
        ]);

        $this->from('/product/'.$product->slug)
            ->post('/cart/add', ['product_id' => $product->id, 'quantity' => 2])
            ->assertRedirect('/product/'.$product->slug)
            ->assertSessionHasErrors('quantity');

        $this->assertSame([], session('cart', []));
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_customer_can_update_and_remove_cart_items(): void
    {
        $product = Product::create([
            'name' => 'Cart Tee', 'slug' => 'cart-tee',
            'price' => 500, 'stock_quantity' => 5, 'is_active' => true,
        ]);

        $this->withSession(['cart' => [$product->id => 1]])
            ->patch('/cart/'.$product->id, ['quantity' => 3])
            ->assertRedirect();
        $this->assertSame(3, session('cart')[$product->id]);

        $this->delete('/cart/'.$product->id)->assertRedirect('/cart');
        $this->assertSame([], session('cart', []));
    }
}
