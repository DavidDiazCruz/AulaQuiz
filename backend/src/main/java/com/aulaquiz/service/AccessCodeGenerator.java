package com.aulaquiz.service;

import com.aulaquiz.repository.TriviaRepository;
import com.aulaquiz.repository.TriviaSessionRepository;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.Locale;

/**
 * Genera códigos de acceso cortos, legibles (sin 0/O ni 1/I) y únicos entre trivias y partidas.
 */
@Component
public class AccessCodeGenerator {

    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int LENGTH = 6;
    private static final int MAX_ATTEMPTS = 50;

    private final SecureRandom random = new SecureRandom();
    private final TriviaRepository triviaRepository;
    private final TriviaSessionRepository sessionRepository;

    public AccessCodeGenerator(TriviaRepository triviaRepository, TriviaSessionRepository sessionRepository) {
        this.triviaRepository = triviaRepository;
        this.sessionRepository = sessionRepository;
    }

    public String generateUniqueCode() {
        for (int i = 0; i < MAX_ATTEMPTS; i++) {
            String code = randomCode();
            if (!triviaRepository.existsByAccessCode(code) && !sessionRepository.existsByJoinCode(code)) {
                return code;
            }
        }
        throw new IllegalStateException("No fue posible generar un código único");
    }

    public static String normalize(String code) {
        return code == null ? "" : code.trim().toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
    }

    private String randomCode() {
        StringBuilder sb = new StringBuilder(LENGTH);
        for (int i = 0; i < LENGTH; i++) {
            sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }
}
