<?php

use App\\Http\\Controllers\\StorefrontController;
use Illuminate\\Support\\Facades\\Route;

Route::get('/', [StorefrontController::class, 'index'])->name('home');
Route::get('/product/{slug}', [StorefrontController::class, 'show'])->name('product.show');
Route::post('/checkout', [StorefrontController::class, 'checkout'])->name('checkout');
Route::get('/order/{orderNumber}/success', [StorefrontController::class, 'success'])->name('order.success');
