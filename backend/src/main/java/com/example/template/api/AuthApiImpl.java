package com.example.template.api;

import com.example.template.api.model.User;
import com.example.template.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class AuthApiImpl implements AuthApi {

    private final AuthService authService;

    public ResponseEntity<String> sendOtp(@RequestParam String phoneNo) {
        String otp = authService.generateOtp(phoneNo);
        String messageBody = "Your OTP is: " + otp + ". It is valid only for 5 minutes.";
        authService.sendSms(phoneNo, messageBody);
        return ResponseEntity.ok("OTP sent successfully");
    }

    public ResponseEntity<String> login(@RequestParam String phoneNo, String otp) {
        return ResponseEntity.ok(authService.loginByOtp(phoneNo, otp));
    }

    public ResponseEntity<String> register(@RequestBody User user) {
        authService.registerUser(user);
        return ResponseEntity.ok("User registered successfully");
    }
}
