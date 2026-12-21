package com.comcon;

import com.comcon.config.AppProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(AppProperties.class)
public class ComConApplication {

    public static void main(String[] args) {
        SpringApplication.run(ComConApplication.class, args);
    }
}
