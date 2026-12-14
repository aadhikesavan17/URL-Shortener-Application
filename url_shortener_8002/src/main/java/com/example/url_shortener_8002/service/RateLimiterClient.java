package com.example.url_shortener_8002.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@Service
public class RateLimiterClient {

    private final RestClient restClient;

    public RateLimiterClient(@Value("${rate.limiter.url:http://localhost:8001}") String rateLimiterUrl) {
        this.restClient = RestClient.builder()
                .baseUrl(rateLimiterUrl)
                .build();
    }

    public boolean isAllowed(String clientIp) {
        try {
            restClient.get()
                    .uri("/api/shorten-check")
                    .header("X-Forwarded-For", clientIp)
                    .retrieve()
                    .toBodilessEntity();
            return true;
        } catch (HttpClientErrorException e) {
            if (e.getStatusCode() == HttpStatus.TOO_MANY_REQUESTS) {
                return false;
            }
            throw e;
        }
    }
}