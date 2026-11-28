package com.starlight.userservice.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@SuppressWarnings("null")
@Component
public class RbacInterceptor implements HandlerInterceptor, WebMvcConfigurer {

    @Override
    public void addInterceptors(@NonNull InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/api/**");
    }

    @Override
    public boolean preHandle(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response, @NonNull Object handler) throws Exception {
        if (!(handler instanceof HandlerMethod method)) {
            return true;
        }
        RequireRole annotation = method.getMethodAnnotation(RequireRole.class);
        if (annotation == null) {
            annotation = method.getBeanType().getAnnotation(RequireRole.class);
        }
        if (annotation == null) {
            return true;
        }

        String role = request.getHeader("X-User-Role");
        String permsHeader = request.getHeader("X-User-Permissions");

        if (role == null || role.isBlank()) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Authentication required\"}");
            return false;
        }

        boolean roleAllowed = annotation.value().length == 0 ||
                Arrays.stream(annotation.value()).anyMatch(r -> r.equalsIgnoreCase(role) || ("SUPER_ADMIN".equalsIgnoreCase(role)));

        if (!annotation.permission().isBlank() && permsHeader != null) {
            Set<String> perms = Arrays.stream(permsHeader.split(","))
                    .map(String::trim)
                    .collect(Collectors.toSet());
            if (!perms.contains(annotation.permission()) && !"SUPER_ADMIN".equalsIgnoreCase(role)) {
                roleAllowed = false;
            }
        }

        if (!roleAllowed) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Access denied: insufficient role or permissions\",\"requiredRole\":\"" +
                    String.join(",", annotation.value()) + "\",\"currentRole\":\"" + role + "\"}");
            return false;
        }
        return true;
    }
}
