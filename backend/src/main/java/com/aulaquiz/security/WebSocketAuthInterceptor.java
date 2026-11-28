package com.aulaquiz.security;

import com.aulaquiz.service.GroupSessionService;
import com.aulaquiz.service.SessionEventPublisher;
import org.springframework.context.annotation.Lazy;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

import java.security.Principal;

/**
 * Autentica la conexión STOMP con el JWT y autoriza cada suscripción: solo el docente anfitrión,
 * los participantes de la partida o un administrador pueden escuchar /topic/sessions/{id}.
 */
@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final GroupSessionService groupSessionService;

    public WebSocketAuthInterceptor(JwtService jwtService, CustomUserDetailsService userDetailsService,
                                    @Lazy GroupSessionService groupSessionService) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.groupSessionService = groupSessionService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }
        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String header = accessor.getFirstNativeHeader("Authorization");
            String token = header != null && header.startsWith("Bearer ") ? header.substring(7).trim() : null;
            AuthUser user = token == null ? null : jwtService.extractUserId(token)
                    .map(userDetailsService::loadById)
                    .filter(AuthUser::isEnabled)
                    .orElse(null);
            if (user == null) {
                throw new MessageDeliveryException("Token inválido o ausente");
            }
            accessor.setUser(new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            AuthUser user = extractUser(accessor.getUser());
            String destination = accessor.getDestination();
            if (user == null || destination == null || !destination.startsWith(SessionEventPublisher.TOPIC_PREFIX)) {
                throw new MessageDeliveryException("Suscripción no permitida");
            }
            Long sessionId;
            try {
                sessionId = Long.parseLong(destination.substring(SessionEventPublisher.TOPIC_PREFIX.length()));
            } catch (NumberFormatException e) {
                throw new MessageDeliveryException("Destino inválido");
            }
            if (!groupSessionService.canSubscribe(sessionId, user)) {
                throw new MessageDeliveryException("No tienes acceso a esta partida");
            }
        } else if (StompCommand.SEND.equals(accessor.getCommand())) {
            // Las acciones se realizan por la API REST; el canal WebSocket es solo de difusión.
            throw new MessageDeliveryException("Envío de mensajes no permitido");
        }
        return message;
    }

    private static AuthUser extractUser(Principal principal) {
        if (principal instanceof UsernamePasswordAuthenticationToken token && token.getPrincipal() instanceof AuthUser u) {
            return u;
        }
        return null;
    }
}
