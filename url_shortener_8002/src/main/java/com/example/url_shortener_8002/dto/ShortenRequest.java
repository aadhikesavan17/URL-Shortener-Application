package com.example.url_shortener_8002.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public class ShortenRequest {
	
	@NotBlank(message = "Original URL is required")
	private String originalUrl;
	
    private String customAlias;
    
    @Positive(message = "Expiration days must be greater than 0")
    private Long expiresInDays;
    
    public ShortenRequest() {
    }
    
	public String getOriginalUrl() {
		return originalUrl;
	}
	public void setOriginalUrl(String originalUrl) {
		this.originalUrl = originalUrl;
	}
	public String getCustomAlias() {
		return customAlias;
	}
	public void setCustomAlias(String customAlias) {
		this.customAlias = customAlias;
	}
	public Long getExpiresInDays() {
		return expiresInDays;
	}
	public void setExpiresInDays(Long expiresInDays) {
		this.expiresInDays = expiresInDays;
	}
    
    
}

