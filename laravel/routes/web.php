<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\StorefrontController;
use Illuminate\Support\Facades\Route;

Route::get('/', [StorefrontController::class, 'index'])->name('home');
Route::get('/product/{slug}', [StorefrontController::class, 'show'])->name('product.show');
Route::get('/cart', [StorefrontController::class, 'cart'])->name('cart.index');
Route::post('/cart/add', [StorefrontController::class, 'addToCart'])->name('cart.add');
Route::patch('/cart/{productId}', [StorefrontController::class, 'updateCart'])->name('cart.update');
Route::delete('/cart/{productId}', [StorefrontController::class, 'removeFromCart'])->name('cart.remove');
Route::post('/checkout', [StorefrontController::class, 'checkout'])->name('checkout');
Route::get('/order/{orderNumber}/success', [StorefrontController::class, 'success'])->name('order.success');

Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('/login', [AdminController::class, 'login'])->name('login');
    Route::post('/login', [AdminController::class, 'authenticate'])->middleware('throttle:5,1')->name('login.submit');
    Route::middleware('admin.session')->group(function () {
        Route::get('/', [AdminController::class, 'dashboard'])->name('dashboard');
        Route::post('/logout', [AdminController::class, 'logout'])->name('logout');
        Route::post('/products', [AdminController::class, 'storeProduct'])->name('products.store');
        Route::patch('/products/{product}', [AdminController::class, 'updateProduct'])->name('products.update');
        Route::patch('/products/{product}/archive', [AdminController::class, 'deleteProduct'])->name('products.archive');
        Route::post('/categories', [AdminController::class, 'storeCategory'])->name('categories.store');
        Route::patch('/categories/{category}', [AdminController::class, 'updateCategory'])->name('categories.update');
        Route::patch('/orders/{order}', [AdminController::class, 'updateOrder'])->name('orders.update');
        Route::patch('/inventory/{product}', [AdminController::class, 'adjustStock'])->name('inventory.adjust');
        Route::patch('/banner', [AdminController::class, 'updateBanner'])->name('banner.update');
    });
});
