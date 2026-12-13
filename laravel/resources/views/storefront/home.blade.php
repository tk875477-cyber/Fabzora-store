<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Fabzora — Modern essentials</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
    @vite(['resources/css/app.css'])
</head>
<body class="store-body">
<header class="site-header">
    <a class="wordmark" href="{{ route('home') }}">F<span>Z</span></a>
    <nav><a href="#collections">Collections</a><a href="#products">Shop</a><a href="#footer">Contact</a></nav>
    <a class="header-cta" href="{{ route('cart.index') }}">Cart ({{ $cartCount }}) ↗</a>
</header>
<main>
    <section class="hero">
        <div class="hero-copy">
            <p class="eyebrow">THE NEW EVERYDAY</p>
            <h1>Wear your<br><em>confidence.</em></h1>
            <p class="hero-sub">Thoughtful style. Everyday comfort. Pieces made to move with you.</p>
            <a class="primary-link" href="#products">Shop the collection <span>→</span></a>
            <div class="hero-note"><b>01 / 03</b><span>Curated essentials for modern living</span></div>
        </div>
        <div class="hero-art" @if(!empty($banner)) style="background-image: url('{{ $banner }}'); background-size: cover; background-position: center" @endif>
            <div class="hero-orbit"></div>
            <div class="hero-panel"><span>FABZORA<br>STUDIO</span><b>FORM<br>MEETS<br>FEELING.</b><small>EST. FOR EVERY DAY</small></div>
            <div class="hero-stamp">FZ<br><small>NEW SEASON</small></div>
        </div>
    </section>
    <section class="benefits">
        <div><b>01</b><span>Easy cash on delivery</span></div>
        <div><b>02</b><span>Carefully selected styles</span></div>
        <div><b>03</b><span>Made for everyday wear</span></div>
    </section>
    <section class="collection-section" id="collections">
        <div class="section-heading"><div><p class="eyebrow">FIND YOUR FIT</p><h2>Shop by category</h2></div><span>Explore the edit →</span></div>
        <div class="category-list">
            @forelse($categories as $category)
                <a class="category-chip" href="#products">{{ $category->name }} <span>↗</span></a>
            @empty
                <a class="category-chip" href="#products">All products <span>↗</span></a>
            @endforelse
        </div>
    </section>
    <section class="products-section" id="products">
        <div class="section-heading"><div><p class="eyebrow">THE FABZORA EDIT</p><h2>Selected for you</h2></div><span>New arrivals / 2026</span></div>
        <div class="product-grid">
            @forelse($products as $product)
                <a class="product-card" href="{{ route('product.show', $product->slug) }}">
                    <div class="product-image">
                        @if($product->image_path)
                            <img src="{{ str_starts_with($product->image_path, 'http') ? $product->image_path : asset('storage/'.$product->image_path) }}" alt="{{ $product->name }}">
                        @else
                            <div class="image-placeholder"><span>FZ</span><small>FABZORA</small></div>
                        @endif
                        @if($product->sale_price)
                            <span class="sale-tag">SPECIAL PRICE</span>
                        @endif
                    </div>
                    <div class="product-meta">
                        <div><h3>{{ $product->name }}</h3><p>{{ $product->category?->name ?? 'FABZORA ESSENTIALS' }}</p></div>
                        <div class="price">
                            ৳{{ number_format((float)($product->sale_price ?? $product->price), 0) }}
                            @if($product->sale_price)
                                <del>৳{{ number_format((float)$product->price, 0) }}</del>
                            @endif
                        </div>
                    </div>
                </a>
            @empty
                <div class="empty-state"><span>FZ</span><h3>Your next favourite starts here.</h3><p>New arrivals are being prepared. Please check back soon.</p></div>
            @endforelse
        </div>
        {{ $products->links() }}
    </section>
    <section class="closing-banner"><p class="eyebrow">A LITTLE MORE YOU</p><h2>Good style is<br><em>always personal.</em></h2><a href="#products">Discover Fabzora ↗</a></section>
</main>
<footer id="footer"><a class="wordmark" href="{{ route('home') }}">F<span>Z</span></a><p>Everyday style, thoughtfully selected.</p><small>© {{ date('Y') }} FABZORA. ALL RIGHTS RESERVED.</small></footer>
</body>
</html>
