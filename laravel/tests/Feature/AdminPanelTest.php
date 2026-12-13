<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.fabzora_admin.email' => 'owner@example.com',
            'services.fabzora_admin.password' => 'test-admin-password',
        ]);
    }

    public function test_admin_dashboard_requires_login(): void
    {
        $this->get('/admin')->assertRedirect('/admin/login');
    }

    public function test_admin_can_sign_in_and_open_dashboard(): void
    {
        $this->post('/admin/login', [
            'email' => 'owner@example.com',
            'password' => 'test-admin-password',
        ])->assertRedirect('/admin');

        $this->get('/admin')->assertOk()->assertSee('Store dashboard');
    }

    public function test_admin_can_create_product_and_category(): void
    {
        $this->withSession(['fabzora_admin' => true])
            ->post('/admin/categories', ['name' => 'Men'])
            ->assertRedirect();

        $category = Category::firstOrFail();

        $this->withSession(['fabzora_admin' => true])
            ->post('/admin/products', [
                'name' => 'Classic Shirt',
                'category_id' => $category->id,
                'price' => 1200,
                'stock_quantity' => 8,
                'is_active' => '1',
            ])->assertRedirect();

        $this->assertDatabaseHas('products', [
            'name' => 'Classic Shirt',
            'slug' => 'classic-shirt',
            'stock_quantity' => 8,
        ]);
    }

    public function test_admin_can_update_order_status(): void
    {
        $order = Order::create([
            'order_number' => 'FZTEST0001',
            'customer_name' => 'Test Customer',
            'phone' => '01700000000',
            'address' => 'Dhaka',
            'subtotal' => 500,
            'delivery_fee' => 80,
            'discount' => 0,
            'total' => 580,
            'payment_method' => 'cod',
            'status' => 'pending',
        ]);

        $this->withSession(['fabzora_admin' => true])
            ->patch('/admin/orders/'.$order->id, ['status' => 'confirmed'])
            ->assertRedirect();

        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'confirmed']);
    }

    public function test_admin_stock_adjustment_records_movement(): void
    {
        $product = Product::create([
            'name' => 'Test Tee',
            'slug' => 'test-tee',
            'price' => 500,
            'stock_quantity' => 3,
        ]);

        $this->withSession(['fabzora_admin' => true])
            ->patch('/admin/inventory/'.$product->id, [
                'movement_type' => 'stock_in',
                'quantity' => 4,
                'note' => 'Restock',
            ])->assertRedirect();

        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock_quantity' => 7]);
        $this->assertDatabaseHas('inventory_movements', [
            'product_id' => $product->id,
            'movement_type' => 'stock_in',
            'quantity' => 4,
        ]);
    }
}
