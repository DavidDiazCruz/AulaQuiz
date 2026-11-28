package com.aulaquiz.service;

import com.aulaquiz.dto.TriviaDtos.OptionRequest;
import com.aulaquiz.dto.TriviaDtos.QuestionRequest;
import com.aulaquiz.entity.Question;
import com.aulaquiz.entity.QuestionType;
import com.aulaquiz.entity.Trivia;
import com.aulaquiz.exception.ApiException;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Reglas de integridad de trivias y preguntas (complementan las restricciones de la base de datos).
 */
@Component
public class TriviaValidator {

    public static final int MIN_OPTIONS = 2;
    public static final int MAX_OPTIONS = 6;

    public void validateQuestion(QuestionRequest request) {
        List<OptionRequest> options = request.options();
        long correctCount = options.stream().filter(OptionRequest::correct).count();
        if (correctCount != 1) {
            throw ApiException.badRequest("Cada pregunta debe tener exactamente una respuesta correcta");
        }
        if (request.type() == QuestionType.TRUE_FALSE) {
            if (options.size() != 2) {
                throw ApiException.badRequest("Las preguntas de verdadero o falso deben tener exactamente 2 opciones");
            }
        } else {
            if (options.size() < MIN_OPTIONS || options.size() > MAX_OPTIONS) {
                throw ApiException.badRequest("Las preguntas de selección múltiple deben tener entre 2 y 6 opciones");
            }
            Set<String> seen = new HashSet<>();
            for (OptionRequest option : options) {
                if (!seen.add(option.text().trim().toLowerCase(Locale.ROOT))) {
                    throw ApiException.badRequest("Las opciones de una pregunta no pueden repetirse");
                }
            }
        }
        validateUrl(request.imageUrl(), "imagen", true);
        validateUrl(request.videoUrl(), "video", false);
        validateUrl(request.resourceUrl(), "recurso externo", false);
    }

    public void validateForPublish(Trivia trivia) {
        List<Question> questions = trivia.getQuestions();
        if (questions.isEmpty()) {
            throw ApiException.badRequest("No puedes publicar una trivia sin preguntas");
        }
        for (Question q : questions) {
            long correct = q.getOptions().stream().filter(o -> o.isCorrect()).count();
            if (q.getOptions().size() < MIN_OPTIONS) {
                throw ApiException.badRequest("La pregunta \"" + abbreviate(q.getText()) + "\" necesita al menos 2 opciones");
            }
            if (correct != 1) {
                throw ApiException.badRequest("La pregunta \"" + abbreviate(q.getText()) + "\" no tiene una respuesta correcta definida");
            }
        }
    }

    private void validateUrl(String url, String label, boolean allowLocalUpload) {
        if (url == null || url.isBlank()) {
            return;
        }
        String value = url.trim();
        if (allowLocalUpload && value.startsWith("/uploads/") && !value.contains("..")) {
            return;
        }
        try {
            URI uri = URI.create(value);
            String scheme = uri.getScheme();
            if (scheme == null || !(scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))
                    || uri.getHost() == null) {
                throw ApiException.badRequest("El enlace de " + label + " debe comenzar por http:// o https://");
            }
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("El enlace de " + label + " no es válido");
        }
    }

    private static String abbreviate(String text) {
        return text.length() > 50 ? text.substring(0, 47) + "..." : text;
    }
}
