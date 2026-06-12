package com.example.template.util;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import lombok.experimental.UtilityClass;

@UtilityClass
public class JwtUtil {

    private static final String SECRET_KEY = "your_secret_key"; // Change this to a strong key
    private static final int EXPIRATION_TIME = 1000 * 60 * 60; // 1 hour

    public static String generateToken(Long userId, String role, String username) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("role", role);
        claims.put("username", username);
        return createToken(claims, String.valueOf(userId));
    }

    private static String createToken(Map<String, Object> claims, String subject) {
        return Jwts.builder()
            .setClaims(claims)
            .setSubject(subject)
            .setIssuedAt(new Date(System.currentTimeMillis()))
            .setExpiration(new Date(System.currentTimeMillis() + EXPIRATION_TIME))
            .signWith(SignatureAlgorithm.HS256, SECRET_KEY)
            .compact();
    }

    public static boolean validateToken(String token) {
        return !isTokenExpired(token);
    }

    public static String extractUserId(String token) {
        return extractAllClaims(token).getSubject();
    }

    public static String extractRole(String token) {
        return (String) extractAllClaims(token).get("role");
    }

    private static Claims extractAllClaims(String token) {
        return Jwts.parser().setSigningKey(SECRET_KEY).parseClaimsJws(token).getBody();
    }

    private static boolean isTokenExpired(String token) {
        return extractAllClaims(token).getExpiration().before(new Date());
    }
}