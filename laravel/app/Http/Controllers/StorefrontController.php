<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Customer;
use App\Models\InventoryMovement;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\StorefrontSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;
use Illuminate\Validation\ValidationException;

class StorefrontController extends Controller
{
    public function index(): View
    {
        return view('storefront.home', [
            'categories' => Category::query()->where('is_active', true)->orderBy('sort_order')->get(),
            'products' => Product::query()->with('category')->where('is_active', true)->latest()->paginate(12),
            'banner' => $this->bannerUrl(),
        ]);
    }

    private function bannerUrl(): ?string
    {
        $banner = StorefrontSetting::where('key', 'homepage_banner')->value('value');
        if (! $banner) {
            return null;
        }

        return str_starts_with($banner, 'http') ? $banner : Storage::disk('public')->url($banner);
    }

    public function show(string $slug): View
    {
        $product = Product::query()->with('category')->where('is_active', true)->where('slug', $slug)->firstOrFail();

        return view('storefront.product', compact('product'));
    }

    public function checkout(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:20'],
            'customer_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
            'address' => ['required', 'string', 'max:2000'],
            'district' => ['nullable', 'string', 'max:100'],
        ]);

        $order = DB::transaction(function () use ($data) {
            $product = Product::query()->whereKey($data['product_id'])->lockForUpdate()->first();

            if (! $product || ! $product->is_active || $product->stock_quantity < $data['quantity']) {
                throw ValidationException::withMessages([
                    'quantity' => 'This product is currently unavailable in the requested quantity.',
                ]);
            }

            $unitPrice = (float) ($product->sale_price ?? $product->price);
            $subtotal = $unitPrice * (int) $data['quantity'];
            $deliveryFee = 80;

            $customer = Customer::create([
                'name' => $data['customer_name'],
                'phone' => $data['phone'],
            ]);

            $order = Order::create([
                'order_number' => 'FZ'.now()->format('ymdHis').random_int(100, 999),
                'customer_id' => $customer->id,
                'customer_name' => $data['customer_name'],
                'phone' => $data['phone'],
                'address' => $data['address'],
                'district' => $data['district'] ?? null,
                'subtotal' => $subtotal,
                'delivery_fee' => $deliveryFee,
                'discount' => 0,
                'total' => $subtotal + $deliveryFee,
                'payment_method' => 'cod',
                'status' => 'pending',
            ]);

            OrderItem::create([
                'order_id' => $order->id,
                'product_id' => $product->id,
                'product_name' => $product->name,
                'unit_price' => $unitPrice,
                'quantity' => $data['quantity'],
                'line_total' => $subtotal,
            ]);

            $product->decrement('stock_quantity', $data['quantity']);

            InventoryMovement::create([
                'product_id' => $product->id,
                'movement_type' => 'sale',
                'quantity' => $data['quantity'],
                'note' => 'Reserved for order '.$order->order_number,
                'reference_type' => Order::class,
                'reference_id' => $order->id,
            ]);

            return $order;
        });

        return redirect()->route('order.success', $order->order_number);
    }

    public function success(string $orderNumber): View
    {
        $order = Order::query()->with('items')->where('order_number', $orderNumber)->firstOrFail();

        return view('storefront.success', compact('order'));
    }
}
