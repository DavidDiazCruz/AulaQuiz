package com.aulaquiz.config;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class DataSourceConfigTest {

    @Test
    void convierteUrlEstiloProveedorCloud() {
        var target = DataSourceConfig.normalize("postgres://ana:secreta@db.example.com/aulaquiz?sslmode=require", "", "");
        assertEquals("jdbc:postgresql://db.example.com:5432/aulaquiz?sslmode=require", target.jdbcUrl());
        assertEquals("ana", target.username());
        assertEquals("secreta", target.password());
    }

    @Test
    void respetaUrlJdbcYCredencialesExplicitas() {
        var target = DataSourceConfig.normalize("jdbc:postgresql://localhost:5432/aulaquiz", "u", "p");
        assertEquals("jdbc:postgresql://localhost:5432/aulaquiz", target.jdbcUrl());
        assertEquals("u", target.username());
    }
}
