<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\InventoryMovement;
use App\Models\Order;
use App\Models\Product;
use App\Models\StorefrontSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class AdminController extends Controller
{
    public function login(): View
    {
        return view('admin.login');
    }

    public function authenticate(Request $request): RedirectResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);
        $email = (string) config('services.fabzora_admin.email');
        $password = (string) config('services.fabzora_admin.password');

        if ($email === '' || $password === '' || ! hash_equals($email, $data['email']) || ! hash_equals($password, $data['password'])) {
            return back()->withErrors(['email' => 'The admin credentials are incorrect.'])->onlyInput('email');
        }

        $request->session()->regenerate();
        $request->session()->put('fabzora_admin', true);

        return redirect()->route('admin.dashboard');
    }

    public function logout(Request $request): RedirectResponse
    {
        $request->session()->forget('fabzora_admin');
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('admin.login');
    }

    public function dashboard(): View
    {
        return view('admin.dashboard', [
            'products' => Product::with('category')->latest()->get(),
            'categories' => Category::orderBy('sort_order')->get(),
            'orders' => Order::with('items')->latest()->limit(100)->get(),
            'movements' => InventoryMovement::with('product')->latest()->limit(30)->get(),
            'stats' => [
                'products' => Product::count(),
                'orders' => Order::count(),
                'pending' => Order::where('status', 'pending')->count(),
                'sales' => Order::whereIn('status', ['confirmed', 'processing', 'shipped', 'delivered'])->sum('total'),
            ],
            'banner' => StorefrontSetting::where('key', 'homepage_banner')->value('value'),
        ]);
    }

    public function storeProduct(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:180'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'sku' => ['nullable', 'string', 'max:100', 'unique:products,sku'],
            'description' => ['nullable', 'string', 'max:10000'],
            'price' => ['required', 'numeric', 'min:0'],
            'sale_price' => ['nullable', 'numeric', 'min:0', 'lte:price'],
            'stock_quantity' => ['required', 'integer', 'min:0'],
            'image_path' => ['nullable', 'url', 'max:2048'],
            'image_file' => ['nullable', 'image', 'max:5120'],
        ]);
        if ($request->hasFile('image_file')) {
            $data['image_path'] = Storage::disk('public')->putFile('products', $request->file('image_file'));
        }
        unset($data['image_file']);
        $data['slug'] = $this->uniqueSlug($data['name']);
        $data['is_active'] = $request->boolean('is_active');
        Product::create($data);

        return back()->with('success', 'Product created.');
    }

    public function updateProduct(Request $request, Product $product): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:180'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'sku' => ['nullable', 'string', 'max:100', Rule::unique('products', 'sku')->ignore($product->id)],
            'description' => ['nullable', 'string', 'max:10000'],
            'price' => ['required', 'numeric', 'min:0'],
            'sale_price' => ['nullable', 'numeric', 'min:0', 'lte:price'],
            'image_path' => ['nullable', 'url', 'max:2048'],
            'image_file' => ['nullable', 'image', 'max:5120'],
        ]);
        if ($request->hasFile('image_file')) {
            if ($product->image_path && ! str_starts_with($product->image_path, 'http')) {
                Storage::disk('public')->delete($product->image_path);
            }
            $data['image_path'] = Storage::disk('public')->putFile('products', $request->file('image_file'));
        }
        unset($data['image_file']);
        if (! $request->filled('image_path') && ! $request->hasFile('image_file')) {
            unset($data['image_path']);
        }
        $data['slug'] = $this->uniqueSlug($data['name'], $product->id);
        $data['is_active'] = $request->boolean('is_active');
        $product->update($data);

        return back()->with('success', 'Product updated.');
    }

    public function deleteProduct(Product $product): RedirectResponse
    {
        $product->update(['is_active' => false]);
        return back()->with('success', 'Product archived and hidden from the storefront.');
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:120']]);
        Category::create([
            'name' => $data['name'],
            'slug' => $this->uniqueCategorySlug($data['name']),
            'is_active' => true,
            'sort_order' => (int) Category::max('sort_order') + 1,
        ]);

        return back()->with('success', 'Category created.');
    }

    public function updateCategory(Request $request, Category $category): RedirectResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:120']]);
        $category->update([
            'name' => $data['name'],
            'slug' => $this->uniqueCategorySlug($data['name'], $category->id),
            'is_active' => $request->boolean('is_active'),
        ]);
        return back()->with('success', 'Category updated.');
    }

    public function updateOrder(Request $request, Order $order): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'])],
            'courier' => ['nullable', 'string', 'max:120'],
            'tracking_number' => ['nullable', 'string', 'max:180'],
        ]);
        DB::transaction(function () use ($order, $data) {
            $lockedOrder = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();
            $wasCancelled = $lockedOrder->status === 'cancelled';
            $willCancel = $data['status'] === 'cancelled';
            if ($wasCancelled && ! $willCancel) {
                abort(422, 'A cancelled order cannot be reopened. Create a new order instead.');
            }

            if ($willCancel && ! $wasCancelled) {
                foreach ($lockedOrder->items as $item) {
                    if (! $item->product_id) {
                        continue;
                    }

                    $product = Product::whereKey($item->product_id)->lockForUpdate()->first();
                    if (! $product) {
                        continue;
                    }

                    $product->increment('stock_quantity', $item->quantity);
                    InventoryMovement::create([
                        'product_id' => $product->id,
                        'movement_type' => 'stock_in',
                        'quantity' => $item->quantity,
                        'note' => 'Returned to stock after cancellation of '.$lockedOrder->order_number,
                        'reference_type' => Order::class,
                        'reference_id' => $lockedOrder->id,
                    ]);
                }
            }

            $lockedOrder->update($data);
        });

        return back()->with('success', 'Order status updated.');
    }

    public function adjustStock(Request $request, Product $product): RedirectResponse
    {
        $data = $request->validate([
            'movement_type' => ['required', Rule::in(['stock_in', 'stock_out'])],
            'quantity' => ['required', 'integer', 'min:1', 'max:100000'],
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        DB::transaction(function () use ($data, $product) {
            $locked = Product::whereKey($product->id)->lockForUpdate()->firstOrFail();
            if ($data['movement_type'] === 'stock_out' && $locked->stock_quantity < $data['quantity']) {
                abort(422, 'Not enough stock for this stock-out adjustment.');
            }
            $locked->increment('stock_quantity', $data['movement_type'] === 'stock_in' ? $data['quantity'] : -$data['quantity']);
            InventoryMovement::create([
                'product_id' => $locked->id,
                'movement_type' => $data['movement_type'],
                'quantity' => $data['quantity'],
                'note' => $data['note'] ?? 'Manual admin adjustment',
            ]);
        });

        return back()->with('success', 'Inventory updated.');
    }

    public function updateBanner(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'banner' => ['nullable', 'url', 'max:2048'],
            'banner_file' => ['nullable', 'image', 'max:5120'],
        ]);
        if ($request->hasFile('banner_file')) {
            $old = StorefrontSetting::where('key', 'homepage_banner')->value('value');
            if ($old && ! str_starts_with($old, 'http')) {
                Storage::disk('public')->delete($old);
            }
            $data['banner'] = Storage::disk('public')->putFile('banners', $request->file('banner_file'));
        }
        if ($request->hasFile('banner_file') || $request->filled('banner')) {
            StorefrontSetting::updateOrCreate(['key' => 'homepage_banner'], ['value' => $data['banner']]);
        }
        return back()->with('success', 'Homepage banner setting saved.');
    }

    private function uniqueSlug(string $name, ?int $ignoreId = null): string
    {
        $base = Str::slug($name) ?: 'product';
        $slug = $base;
        $i = 2;
        while (Product::where('slug', $slug)->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))->exists()) {
            $slug = $base.'-'.$i++;
        }
        return $slug;
    }

    private function uniqueCategorySlug(string $name, ?int $ignoreId = null): string
    {
        $base = Str::slug($name) ?: 'category';
        $slug = $base;
        $i = 2;
        while (Category::where('slug', $slug)->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))->exists()) {
            $slug = $base.'-'.$i++;
        }
        return $slug;
    }
}
