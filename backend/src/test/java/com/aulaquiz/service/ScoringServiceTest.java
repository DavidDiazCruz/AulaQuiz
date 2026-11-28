package com.aulaquiz.service;

import com.aulaquiz.entity.Question;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class ScoringServiceTest {

    private final ScoringService scoring = new ScoringService();

    private Question question(int points, int seconds) {
        Question q = new Question();
        q.setPoints(points);
        q.setTimeLimitSeconds(seconds);
        return q;
    }

    @Test
    void respuestaInstantaneaOtorgaPuntajeCompleto() {
        assertEquals(1000, scoring.pointsFor(question(1000, 20), true, 0));
    }

    @Test
    void respuestaAlLimiteOtorgaLaMitad() {
        assertEquals(500, scoring.pointsFor(question(1000, 20), true, 20_000));
        assertEquals(500, scoring.pointsFor(question(1000, 20), true, 99_000));
    }

    @Test
    void incorrectaNoSumaPuntos() {
        assertEquals(0, scoring.pointsFor(question(1000, 20), false, 100));
    }

    @Test
    void elPuntajeNuncaSuperaElMaximoNiEsNegativo() {
        int p = scoring.pointsFor(question(700, 10), true, -5000);
        assertTrue(p >= 0 && p <= 700);
    }

    @Test
    void validaTiempoConMargen() {
        assertTrue(scoring.isWithinTime(question(1000, 10), 10_000 + ScoringService.GRACE_MILLIS));
        assertFalse(scoring.isWithinTime(question(1000, 10), 10_001 + ScoringService.GRACE_MILLIS));
    }

    @Test
    void calculaPorcentajeConDosDecimales() {
        assertEquals(new BigDecimal("33.33"), scoring.percentage(1, 3));
        assertEquals(new BigDecimal("0.00"), scoring.percentage(0, 0));
        assertEquals(new BigDecimal("100.00"), scoring.percentage(4, 4));
    }
}
