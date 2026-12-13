<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\InventoryMovement;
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


    public function test_cancelling_order_restores_stock_only_once(): void
    {
        $product = Product::create(['name' => 'Reserved Tee', 'slug' => 'reserved-tee', 'price' => 500, 'stock_quantity' => 2]);
        $order = Order::create([
            'order_number' => 'FZCANCEL0001', 'customer_name' => 'Test Customer',
            'phone' => '01700000000', 'address' => 'Dhaka', 'subtotal' => 1000,
            'delivery_fee' => 80, 'discount' => 0, 'total' => 1080,
            'payment_method' => 'cod', 'status' => 'pending',
        ]);
        OrderItem::create([
            'order_id' => $order->id, 'product_id' => $product->id,
            'product_name' => $product->name, 'unit_price' => 500,
            'quantity' => 2, 'line_total' => 1000,
        ]);

        $this->withSession(['fabzora_admin' => true])
            ->patch('/admin/orders/'.$order->id, ['status' => 'cancelled'])->assertRedirect();
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock_quantity' => 4]);

        $this->withSession(['fabzora_admin' => true])
            ->patch('/admin/orders/'.$order->id, ['status' => 'cancelled'])->assertRedirect();
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock_quantity' => 4]);
        $this->assertSame(1, InventoryMovement::where('note', 'Returned to stock after cancellation of '.$order->order_number)->count());

        $this->withSession(['fabzora_admin' => true])
            ->patch('/admin/orders/'.$order->id, ['status' => 'confirmed'])->assertStatus(422);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock_quantity' => 4]);
    }

    public function test_admin_can_upload_product_and_homepage_images(): void
    {
        Storage::fake('public');
        $this->withSession(['fabzora_admin' => true])->post('/admin/products', [
            'name' => 'Photo Shirt', 'price' => 900, 'stock_quantity' => 2,
            'is_active' => '1', 'image_file' => UploadedFile::fake()->image('shirt.jpg'),
        ])->assertRedirect();
        $product = Product::where('name', 'Photo Shirt')->firstOrFail();
        Storage::disk('public')->assertExists($product->image_path);

        $this->withSession(['fabzora_admin' => true])->patch('/admin/banner', [
            'banner_file' => UploadedFile::fake()->image('cover.jpg'),
        ])->assertRedirect();
        $banner = \App\Models\StorefrontSetting::where('key', 'homepage_banner')->value('value');
        Storage::disk('public')->assertExists($banner);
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

    public function test_customer_can_place_cod_order_and_stock_is_reserved(): void
    {
        $product = Product::create([
            'name' => 'Checkout Shirt',
            'slug' => 'checkout-shirt',
            'price' => 700,
            'stock_quantity' => 5,
            'is_active' => true,
        ]);

        $response = $this->post('/checkout', [
            'product_id' => $product->id,
            'quantity' => 2,
            'customer_name' => 'Checkout Customer',
            'phone' => '01700000000',
            'address' => 'House 1, Dhaka',
            'district' => 'Dhaka',
        ]);

        $order = Order::firstOrFail();
        $response->assertRedirect('/order/'.$order->order_number.'/success');
        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'payment_method' => 'cod',
            'status' => 'pending',
            'total' => 1480,
        ]);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock_quantity' => 3]);
        $this->assertDatabaseHas('inventory_movements', [
            'product_id' => $product->id,
            'movement_type' => 'sale',
            'quantity' => 2,
        ]);
    }

    public function test_checkout_rejects_quantity_above_available_stock(): void
    {
        $product = Product::create([
            'name' => 'Low Stock Shirt',
            'slug' => 'low-stock-shirt',
            'price' => 700,
            'stock_quantity' => 1,
            'is_active' => true,
        ]);

        $this->from('/product/'.$product->slug)->post('/checkout', [
            'product_id' => $product->id,
            'quantity' => 2,
            'customer_name' => 'Checkout Customer',
            'phone' => '01700000000',
            'address' => 'House 1, Dhaka',
        ])->assertRedirect('/product/'.$product->slug)
            ->assertSessionHasErrors('quantity');

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock_quantity' => 1]);
    }
}
