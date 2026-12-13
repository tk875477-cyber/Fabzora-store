<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;

class CourierIntegration extends Model
{
    protected $fillable = ['provider', 'encrypted_credentials', 'enabled', 'verified', 'last_test_at'];

    protected function casts(): array
    {
        return ['encrypted_credentials' => 'encrypted:array', 'enabled' => 'boolean', 'verified' => 'boolean', 'last_test_at' => 'datetime'];
    }
}
