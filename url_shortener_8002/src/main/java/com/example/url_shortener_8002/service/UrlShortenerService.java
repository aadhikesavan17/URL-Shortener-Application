package com.example.url_shortener_8002.service;

import com.example.url_shortener_8002.dto.ShortenRequest;
import com.example.url_shortener_8002.dto.ShortenResponse;
import com.example.url_shortener_8002.util.Base62Util;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;

@Service
public class UrlShortenerService {

    private static final String ID_COUNTER_KEY = "url:global:id";
    private static final String URL_KEY_PREFIX = "url:code:";

    private final StringRedisTemplate redisTemplate;

    @Value("${server.port:8002}")
    private String port;

    @Value("${url.default-expiry-days:30}")
    private long defaultExpiryDays;

    public UrlShortenerService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    // -------------------------------------------------------------
    // 1. CREATE: Shorten URL & Save to Redis with TTL
    // -------------------------------------------------------------
    public ShortenResponse createShortUrl(ShortenRequest request) {
        String rawUrl = request.getOriginalUrl();
        validateUrl(rawUrl);

        long days = (request.getExpiresInDays() != null && request.getExpiresInDays() > 0)
                ? request.getExpiresInDays()
                : defaultExpiryDays;
        Duration ttl = Duration.ofDays(days);

        String shortCode;
        if (request.getCustomAlias() != null && !request.getCustomAlias().isBlank()) {
            shortCode = request.getCustomAlias().trim();
            // Atomic SETNX with TTL ensures custom aliases cannot overwrite existing links
            Boolean created = redisTemplate.opsForValue().setIfAbsent(
                    URL_KEY_PREFIX + shortCode,
                    rawUrl.trim(),
                    ttl
            );
            if (Boolean.FALSE.equals(created)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Custom alias already in use: " + shortCode);
            }
        } else {
            // Atomic Redis counter for collision-free Base62 ID generation
            Long id = redisTemplate.opsForValue().increment(ID_COUNTER_KEY);
            long sequence = (id != null ? id : 1L) + 100000L;
            shortCode = Base62Util.encode(sequence);

            saveToRedis(shortCode, rawUrl.trim(), ttl);
        }

        String shortUrl = "http://localhost:" + port + "/" + shortCode;
        return new ShortenResponse(
                shortCode,
                shortUrl,
                rawUrl.trim(),
                ttl.toSeconds(),
                Instant.now().plus(ttl)
        );
    }

    // -------------------------------------------------------------
    // 2. REDIRECT: Fast Sub-10ms Redis Lookup
    // -------------------------------------------------------------
    public String getOriginalUrl(String shortCode) {
        String longUrl = redisTemplate.opsForValue().get(URL_KEY_PREFIX + shortCode);
        if (longUrl == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Short URL not found or expired");
        }
        return longUrl;
    }

    // -------------------------------------------------------------
    // 3. DELETE: Remove Short URL from Redis
    // -------------------------------------------------------------
    public void deleteUrl(String shortCode) {
        Boolean deleted = redisTemplate.delete(URL_KEY_PREFIX + shortCode);
        if (Boolean.FALSE.equals(deleted)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Short URL not found: " + shortCode);
        }
    }

    // -------------------------------------------------------------
    // 4. HELPER: Redis Storage Writer (with TTL Expiration)
    // -------------------------------------------------------------
    private void saveToRedis(String shortCode, String originalUrl, Duration ttl) {
        redisTemplate.opsForValue().set(URL_KEY_PREFIX + shortCode, originalUrl, ttl);
    }

    // -------------------------------------------------------------
    // 5. HELPER: URL Validation & Loop Prevention
    // -------------------------------------------------------------
    private void validateUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Original URL is required");
        }
        try {
            URI uri = URI.create(rawUrl.trim());
            String scheme = uri.getScheme();
            if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "URL must start with http:// or https://");
            }
            if (uri.getHost() == null || uri.getHost().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid URL host");
            }
            if (uri.getHost().equalsIgnoreCase("localhost") && String.valueOf(uri.getPort()).equals(port)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot shorten an already shortened URL");
            }
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Malformed URL format");
        }
    }
}