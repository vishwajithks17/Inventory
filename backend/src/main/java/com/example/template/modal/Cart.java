package com.example.template.modal;

import com.example.template.api.model.Item;
import java.util.Date;
import java.util.List;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class Cart {
    private List<Item> items;
    private Date createdDate;

}
