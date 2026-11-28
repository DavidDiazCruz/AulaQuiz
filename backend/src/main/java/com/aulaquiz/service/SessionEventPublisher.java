package com.aulaquiz.service;

import com.aulaquiz.dto.SessionDtos.SessionStateDto;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

/**
 * Difunde el estado de una partida grupal a todos los suscriptores del tópico de la sesión.
 */
@Component
public class SessionEventPublisher {

    public static final String TOPIC_PREFIX = "/topic/sessions/";

    private final SimpMessagingTemplate messagingTemplate;

    public SessionEventPublisher(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void publish(SessionStateDto state) {
        messagingTemplate.convertAndSend(TOPIC_PREFIX + state.sessionId(), state.withEvent(state.event()));
    }
}
