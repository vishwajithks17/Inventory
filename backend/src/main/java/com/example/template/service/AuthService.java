package com.example.template.service;

import com.example.template.api.model.User;
import com.example.template.entities.UserEntity;
import com.example.template.enums.ErrorCodes;
import com.example.template.exception.AuthenticationException;
import com.example.template.util.JwtUtil;
import com.github.benmanes.caffeine.cache.Cache;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import java.util.Arrays;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import lombok.extern.log4j.Log4j2;
import org.apache.commons.lang3.RandomStringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Log4j2
@Service
@RequiredArgsConstructor
public class AuthService {

    @Value("${twilio.phone.number}")
    private String fromPhoneNumber;

    @Value("${feature.registration.enabled:false}")
    private boolean registrationEnabled;

    private final UserService userService;
    private final Cache<String, String> otpCache;
    private final Environment environment;

    public void sendSms(String toPhoneNumber, String messageBody) {
        if(Arrays.asList(environment.getActiveProfiles()).contains("dev")) {
            LOGGER.info("No SMS sent in dev mode");
        } else {
            String normalizedNumber = normalizePhoneNumber(toPhoneNumber);
            Message.creator(
                    new PhoneNumber(normalizedNumber),
                    new PhoneNumber(fromPhoneNumber),
                    messageBody)
                .create();
        }
    }

    private String normalizePhoneNumber(String phoneNumber) {
        String cleaned = phoneNumber.replaceAll("[^+\\d]", "");
        if (!cleaned.startsWith("+")) {
            throw new AuthenticationException(HttpStatus.BAD_REQUEST, ErrorCodes.INVALID_PHONE_NUMBER);
        }
        return cleaned;
    }

    public String generateOtp(String phoneNo) {
        String otp;
        if(Arrays.asList(environment.getActiveProfiles()).contains("dev")) {
            otp = "123456";
        } else {
            otp = RandomStringUtils.secure().nextNumeric(6);
        }
        otpCache.put(phoneNo, otp);
        return otp;
    }

    public boolean validateOtp(String phoneNo, String otp) {
        String cachedOtp = otpCache.getIfPresent(phoneNo);
        return otp.equals(cachedOtp);
    }

    public void clearOtp(String phoneNo) {
        otpCache.invalidate(phoneNo);
    }

    public String generateToken(Long userId) {
        UserEntity user = userService.getUserById(userId);
        return JwtUtil.generateToken(userId, user.getRole(), user.getName());
    }

    public String loginByOtp(String phoneNo, String otp) {
        if (!validateOtp(phoneNo, otp)) {
            throw new AuthenticationException(HttpStatus.UNAUTHORIZED, ErrorCodes.INVALID_OTP);
        }
        clearOtp(phoneNo);
        Long userId = userService.getUserIdByPhoneNo(phoneNo);
        if (userId == null) {
            if (registrationEnabled) {
                throw new AuthenticationException(HttpStatus.NOT_FOUND, ErrorCodes.USER_NOT_FOUND);
            }
            userId = userService.createUserForPhone(phoneNo);
        }
        return generateToken(userId);
    }

    public void registerUser(User user) {
        if(Objects.nonNull(user.getOtp()) && validateOtp(user.getPhoneNo(), user.getOtp())) {
            clearOtp(user.getPhoneNo());
            userService.registerUser(user);
        } else {
            throw new AuthenticationException(HttpStatus.BAD_REQUEST, ErrorCodes.INVALID_OTP);
        }
    }
}
