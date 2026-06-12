package com.example.template.util;

import com.example.template.api.model.Item;
import com.opencsv.bean.CsvToBean;
import com.opencsv.bean.CsvToBeanBuilder;
import lombok.experimental.UtilityClass;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.List;

@UtilityClass
public class CSVUtil {

    public static List<Item> readCsvToDto(MultipartFile file) throws IOException {
        try (var reader = new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8)) {
            CsvToBean<Item> csvToBean = new CsvToBeanBuilder<Item>(reader)
                .withType(Item.class)
                .withIgnoreLeadingWhiteSpace(true)
                .build();
            return csvToBean.parse();
        }
    }
}
