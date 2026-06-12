package com.example.template.configuration;

import com.example.template.enums.ErrorCodes;
import com.example.template.util.JwtUtil;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtRequestFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
        throws ServletException, IOException {
        final String authorizationHeader = request.getHeader("Authorization");

        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            String jwt = authorizationHeader.substring(7);

            String userId;
            String role;
            try {
                userId = JwtUtil.extractUserId(jwt);
                role = JwtUtil.extractRole(jwt);
            } catch (ExpiredJwtException e) {
                writeErrorResponse(response, HttpServletResponse.SC_UNAUTHORIZED, ErrorCodes.TOKEN_EXPIRED);
                return;
            } catch (JwtException e) {
                writeErrorResponse(response, HttpServletResponse.SC_UNAUTHORIZED, ErrorCodes.INVALID_TOKEN);
                return;
            }

            if (userId != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                if (JwtUtil.validateToken(jwt)) {
                    List<GrantedAuthority> authorities = new ArrayList<>();
                    authorities.add(new SimpleGrantedAuthority(role));
                    UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(userId, null, authorities);
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                } else {
                    writeErrorResponse(response, HttpServletResponse.SC_UNAUTHORIZED, ErrorCodes.INVALID_TOKEN);
                    return;
                }
            }
        }

        chain.doFilter(request, response);
    }

    private void writeErrorResponse(HttpServletResponse response, int status, ErrorCodes errorCode) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(
            "{\"errorCode\":\"" + errorCode.getCode() + "\",\"errorMessage\":\"" + errorCode.getMessage() + "\"}"
        );
    }
}