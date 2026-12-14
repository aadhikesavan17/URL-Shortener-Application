package com.example.url_shortener_8002.dto;

import java.time.Instant;

public record ShortenResponse(
        String shortCode,
        String shortUrl,
        String originalUrl,
        long expirySeconds,
        Instant expiresAt
) {}