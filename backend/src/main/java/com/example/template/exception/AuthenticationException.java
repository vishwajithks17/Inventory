package com.example.template.exception;

import com.example.template.enums.ErrorCodes;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.springframework.http.HttpStatusCode;

/**
 * Custom exception for authentication-related errors.
 */
@EqualsAndHashCode(callSuper = true)
@Data
public class AuthenticationException extends RuntimeException {

    private final HttpStatusCode statusCode;
    private final ErrorCodes errorCode;

    public AuthenticationException(HttpStatusCode status, ErrorCodes errorCode) {
        super(errorCode.getMessage());
        this.statusCode = status;
        this.errorCode = errorCode;
    }
}
