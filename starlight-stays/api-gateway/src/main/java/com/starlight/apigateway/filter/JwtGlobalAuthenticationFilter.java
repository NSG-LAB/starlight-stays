package com.starlight.apigateway.filter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.stream.Collectors;

@Component
public class JwtGlobalAuthenticationFilter implements GlobalFilter, Ordered {

    @Value("${jwt.secret:${JWT_SECRET:StarlightStaysSuperSecretKeyForJwtValidation2026}}")
    private String jwtSecret;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getURI().getPath();
        HttpMethod method = exchange.getRequest().getMethod();

        // Always strip client-supplied identity headers to prevent spoofing
        ServerHttpRequest.Builder sanitizedBuilder = exchange.getRequest().mutate()
                .headers(h -> {
                    h.remove("X-User-Id");
                    h.remove("X-Username");
                    h.remove("X-User-Role");
                    h.remove("X-User-Permissions");
                });

        // 1. Bypass authentication for public endpoints, WebSockets, Actuator, and Fallback
        if (path.contains("/login") ||
            path.contains("/register") ||
            path.contains("/oauth2") ||
            path.contains("/2fa") ||
            path.contains("/ws-starlight") ||
            path.contains("/ws-chat") ||
            path.startsWith("/actuator") ||
            path.startsWith("/fallback") ||
            path.startsWith("/api/concierge") ||
            path.startsWith("/api/chat") ||
            path.contains("/notifications/pdf") ||
            (HttpMethod.GET.equals(method) && (
                path.startsWith("/api/rooms") ||
                path.startsWith("/api/room-types") ||
                path.startsWith("/api/reviews") ||
                path.startsWith("/api/addons")))) {
            return chain.filter(exchange.mutate().request(sanitizedBuilder.build()).build());
        }

        // 2. Extract Authorization Header
        if (!exchange.getRequest().getHeaders().containsKey(HttpHeaders.AUTHORIZATION)) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        String authHeader = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        String token = authHeader.substring(7);

        // 3. Validate Token Signature and Extract RBAC Claims
        Claims claims;
        try {
            claims = Jwts.parserBuilder()
                    .setSigningKey(Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8)))
                    .build()
                    .parseClaimsJws(token)
                    .getBody();
        } catch (Exception e) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        String username = claims.getSubject() != null ? claims.getSubject() : "";
        Object userIdObj = claims.get("userId");
        String userId = userIdObj != null ? String.valueOf(userIdObj) : "";
        String role = claims.get("role", String.class);
        if (role == null || role.isBlank()) {
            role = "admin".equalsIgnoreCase(username) ? "SUPER_ADMIN" : "GUEST";
        }
        Object permsObj = claims.get("permissions");
        String perms = "";
        if (permsObj instanceof List<?> list) {
            perms = list.stream().map(String::valueOf).collect(Collectors.joining(","));
        }

        ServerHttpRequest enrichedRequest = sanitizedBuilder
                .header("X-User-Id", userId)
                .header("X-Username", username)
                .header("X-User-Role", role)
                .header("X-User-Permissions", perms)
                .build();

        // 4. Proceed to the target microservice with verified identity headers
        return chain.filter(exchange.mutate().request(enrichedRequest).build());
    }

    @Override
    public int getOrder() {
        return -1;
    }
}
