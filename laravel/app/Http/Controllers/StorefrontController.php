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
            'cartCount' => array_sum(session('cart', [])),
        ]);
    }

    private function bannerUrl(): ?string
    {
        $banner = StorefrontSetting::where('key', 'homepage_banner')->value('value');
        if (! $banner) return null;
        return str_starts_with($banner, 'http') ? $banner : Storage::disk('public')->url($banner);
    }

    public function show(string $slug): View
    {
        $product = Product::query()->with('category')->where('is_active', true)->where('slug', $slug)->firstOrFail();
        return view('storefront.product', ['product' => $product, 'cartCount' => array_sum(session('cart', []))]);
    }

    public function addToCart(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:20'],
        ]);
        $product = Product::query()->whereKey($data['product_id'])->where('is_active', true)->firstOrFail();
        $cart = session('cart', []);
        $quantity = (int) ($cart[$product->id] ?? 0) + (int) $data['quantity'];
        if ($quantity > $product->stock_quantity) {
            return back()->withErrors(['quantity' => 'The requested quantity is more than available stock.']);
        }
        $cart[$product->id] = $quantity;
        session(['cart' => $cart]);
        return redirect()->route('cart.index')->with('success', 'Product added to your cart.');
    }

    public function cart(): View
    {
        $cart = session('cart', []);
        $products = Product::query()->whereIn('id', array_keys($cart))->where('is_active', true)->get()->keyBy('id');
        $items = collect($cart)->map(function ($quantity, $id) use ($products) {
            $product = $products->get($id);
            if (! $product) return null;
            return ['product' => $product, 'quantity' => (int) $quantity,
                'line_total' => (float) ($product->sale_price ?? $product->price) * (int) $quantity];
        })->filter();
        return view('storefront.cart', [
            'items' => $items, 'subtotal' => $items->sum('line_total'),
            'deliveryFee' => $items->isEmpty() ? 0 : 80, 'cartCount' => array_sum($cart),
        ]);
    }

    public function updateCart(Request $request, int $productId): RedirectResponse
    {
        $data = $request->validate(['quantity' => ['required', 'integer', 'min:1', 'max:20']]);
        $product = Product::query()->whereKey($productId)->where('is_active', true)->firstOrFail();
        if ($data['quantity'] > $product->stock_quantity) {
            return back()->withErrors(['quantity' => 'The requested quantity is more than available stock.']);
        }
        $cart = session('cart', []);
        $cart[$productId] = (int) $data['quantity'];
        session(['cart' => $cart]);
        return back()->with('success', 'Cart updated.');
    }

    public function removeFromCart(int $productId): RedirectResponse
    {
        $cart = session('cart', []);
        unset($cart[$productId]);
        session(['cart' => $cart]);
        return redirect()->route('cart.index')->with('success', 'Item removed from cart.');
    }

    public function checkout(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
            'address' => ['required', 'string', 'max:2000'],
            'district' => ['nullable', 'string', 'max:100'],
        ]);
        $cart = session('cart', []);
        if (empty($cart)) throw ValidationException::withMessages(['cart' => 'Your cart is empty.']);

        $order = DB::transaction(function () use ($data, $cart) {
            $products = Product::query()->whereIn('id', array_keys($cart))->orderBy('id')->lockForUpdate()->get()->keyBy('id');
            $subtotal = 0;
            $lines = [];
            foreach ($cart as $productId => $quantity) {
                $product = $products->get($productId);
                $quantity = (int) $quantity;
                if (! $product || ! $product->is_active || $quantity < 1 || $quantity > $product->stock_quantity) {
                    throw ValidationException::withMessages(['cart' => 'One or more products are unavailable or no longer have enough stock. Please review your cart.']);
                }
                $unitPrice = (float) ($product->sale_price ?? $product->price);
                $lineTotal = $unitPrice * $quantity;
                $subtotal += $lineTotal;
                $lines[] = ['product' => $product, 'quantity' => $quantity, 'unit_price' => $unitPrice, 'line_total' => $lineTotal];
            }

            $deliveryFee = 80;
            $customer = Customer::create(['name' => $data['customer_name'], 'phone' => $data['phone']]);
            $order = Order::create([
                'order_number' => 'FZ'.now()->format('ymdHis').random_int(100, 999),
                'customer_id' => $customer->id, 'customer_name' => $data['customer_name'],
                'phone' => $data['phone'], 'address' => $data['address'],
                'district' => $data['district'] ?? null, 'subtotal' => $subtotal,
                'delivery_fee' => $deliveryFee, 'discount' => 0, 'total' => $subtotal + $deliveryFee,
                'payment_method' => 'cod', 'status' => 'pending',
            ]);
            foreach ($lines as $line) {
                $product = $line['product'];
                OrderItem::create([
                    'order_id' => $order->id, 'product_id' => $product->id,
                    'product_name' => $product->name, 'unit_price' => $line['unit_price'],
                    'quantity' => $line['quantity'], 'line_total' => $line['line_total'],
                ]);
                $product->decrement('stock_quantity', $line['quantity']);
                InventoryMovement::create([
                    'product_id' => $product->id, 'movement_type' => 'sale',
                    'quantity' => $line['quantity'], 'note' => 'Reserved for order '.$order->order_number,
                    'reference_type' => Order::class, 'reference_id' => $order->id,
                ]);
            }
            return $order;
        });
        $request->session()->forget('cart');
        return redirect()->route('order.success', $order->order_number);
    }

    public function success(string $orderNumber): View
    {
        $order = Order::query()->with('items')->where('order_number', $orderNumber)->firstOrFail();
        return view('storefront.success', compact('order'));
    }
}
