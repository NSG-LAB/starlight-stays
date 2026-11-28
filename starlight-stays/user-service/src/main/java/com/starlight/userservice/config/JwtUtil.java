package com.starlight.userservice.config;

import com.starlight.userservice.entity.Permission;
import com.starlight.userservice.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

@SuppressWarnings("null")
@Component
public class JwtUtil {

    @Value("${jwt.secret:${JWT_SECRET:StarlightStaysSuperSecretKeyForJwtValidation2026}}")
    private String jwtSecret;

    private Key getSigningKey() {
        return Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(String username) {
        return Jwts.builder()
                .setSubject(username)
                .claim("role", "GUEST")
                .claim("permissions", Collections.emptyList())
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + 1000L * 60 * 60 * 4)) // 4 hours validity
                .signWith(getSigningKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    public String generateToken(User user) {
        String roleName = user.getRoleEntity() != null
                ? user.getRoleEntity().getRoleName()
                : (user.getRole() != null ? user.getRole() : "GUEST");

        List<String> permissions = user.getRoleEntity() != null
                ? user.getRoleEntity().getPermissions().stream()
                    .map(Permission::getPermissionName)
                    .collect(Collectors.toList())
                : Collections.emptyList();

        return Jwts.builder()
                .setSubject(user.getUsername())
                .claim("userId", user.getId())
                .claim("role", roleName)
                .claim("permissions", permissions)
                .claim("fullName", user.getFullName() != null ? user.getFullName() : user.getUsername())
                .claim("email", user.getEmail() != null ? user.getEmail() : user.getUsername() + "@starlightstays.luxury")
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + 1000L * 60 * 60 * 4)) // 4 hours validity
                .signWith(getSigningKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    public Claims extractAllClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getSigningKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    public String extractUsername(String token) {
        return extractAllClaims(token).getSubject();
    }
}
