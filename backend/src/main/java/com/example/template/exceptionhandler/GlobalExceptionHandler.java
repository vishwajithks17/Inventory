package com.example.template.exceptionhandler;

import com.example.template.api.model.ErrorResponse;
import com.example.template.exception.AuthenticationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(basePackages = "com.example.template")
public class GlobalExceptionHandler {

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErrorResponse> handleAuthenticationException(AuthenticationException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(
            ErrorResponse.builder().errorCode(ex.getErrorCode().getCode()).errorMessage(ex.getErrorCode().getMessage())
                .build());
    }

}
