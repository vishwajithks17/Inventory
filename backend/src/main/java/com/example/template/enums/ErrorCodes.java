package com.example.template.enums;

import lombok.Getter;

@Getter
public enum ErrorCodes {
    USER_NOT_FOUND("USER_NOT_FOUND", "User not found for provided details"),
    INVALID_OTP("INVALID_OTP", "The provided OTP is invalid"),
    INVALID_PHONE_NUMBER("INVALID_PHONE_NUMBER", "The provided phone number is invalid"),
    TOKEN_EXPIRED("TOKEN_EXPIRED", "Your session has expired. Please log in again."),
    INVALID_TOKEN("INVALID_TOKEN", "Invalid authentication token."),
    INTERNAL_SERVER_ERROR("INTERNAL_SERVER_ERROR", "An unexpected error occurred. Please try again later");

    private final String code;
    private final String message;

    ErrorCodes(String code, String message) {
        this.code = code;
        this.message = message;
    }
}
