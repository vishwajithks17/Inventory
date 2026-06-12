package com.example.template.mapper;

import com.example.template.api.model.Item;
import com.example.template.entities.ItemEntity;
import com.example.template.entities.UserEntity;
import com.example.template.api.model.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface CustomMapper {

    ItemEntity toItemEntity(Item items);

    Item toItem(ItemEntity itemEntities);

    @Mapping(target = "role", expression = "java(user.getRole() != null ? user.getRole().getValue() : \"USER\")")
    UserEntity toUserEntity(User user);
}
