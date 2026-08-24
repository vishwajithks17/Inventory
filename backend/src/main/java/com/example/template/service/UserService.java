package com.example.template.service;

import com.example.template.entities.UserEntity;
import com.example.template.mapper.CustomMapper;
import com.example.template.api.model.User;
import com.example.template.repository.UserRepository;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final CustomMapper customMapper;

    public void registerUser(User user) {
        userRepository.save(customMapper.toUserEntity(user));
    }

    public UserEntity getUserById(Long userId) {
        return userRepository.findById(userId).orElse(null);
    }

    public Long getUserIdByPhoneNo(String phoneNo) {
        UserEntity user = getUserByPhoneNo(phoneNo);
        if(Objects.nonNull(user)) {
            return user.getId();
        }
        return null;
    }

    public Long createUserForPhone(String phoneNo) {
        UserEntity user = new UserEntity();
        user.setPhoneNo(phoneNo);
        user.setName(phoneNo);
        user.setRole(User.RoleEnum.USER.getValue());
        return userRepository.save(user).getId();
    }

    public UserEntity getUserByPhoneNo(String phoneNo) {
        return userRepository.findByPhoneNo(phoneNo);
    }

    public UserEntity createUser(UserEntity userEntity) {
        return userRepository.save(userEntity);
    }
}
