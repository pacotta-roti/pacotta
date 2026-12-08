<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KatalogRenderTest extends TestCase
{
    use RefreshDatabase;

    public function test_katalog_renders_with_products_categories_and_no_login_guard_for_catalog(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('katalog')
                ->has('products')
                ->has('categories'));
    }
}
