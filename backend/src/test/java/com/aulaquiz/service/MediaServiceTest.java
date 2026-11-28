package com.aulaquiz.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class MediaServiceTest {

    @Test
    void detectaFirmasDeImagen() {
        assertEquals("image/png", MediaService.detectType(new byte[]{(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10}));
        assertEquals("image/jpeg", MediaService.detectType(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0}));
        assertEquals("image/gif", MediaService.detectType("GIF89a".getBytes()));
        assertEquals("unknown", MediaService.detectType("<script>".getBytes()));
    }
}
