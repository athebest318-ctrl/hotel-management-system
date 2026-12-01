<?php

namespace Tests\Feature;

use Tests\TestCase;

class HealthTest extends TestCase
{
    public function test_health_endpoint_returns_success(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'application' => 'Hotel Management System',
                'database' => 'connected',
                'status' => 'healthy',
            ]);
    }

    public function test_frontend_can_access_api(): void
    {
        $response = $this->withHeaders([
            'Origin' => 'http://127.0.0.1:5173',
        ])->getJson('/api/v1/health');

        $response->assertStatus(200)
            ->assertHeader(
                'Access-Control-Allow-Origin',
                'http://127.0.0.1:5173'
            )
            ->assertHeader(
                'Access-Control-Allow-Credentials',
                'true'
            );
    }
}