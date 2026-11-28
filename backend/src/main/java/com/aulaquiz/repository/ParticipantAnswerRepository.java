package com.aulaquiz.repository;

import com.aulaquiz.entity.ParticipantAnswer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ParticipantAnswerRepository extends JpaRepository<ParticipantAnswer, Long> {

    boolean existsByParticipant_IdAndQuestion_Id(Long participantId, Long questionId);

    @Query("""
            select a from ParticipantAnswer a
            left join fetch a.selectedOption
            where a.participant.id = :participantId
            """)
    List<ParticipantAnswer> findByParticipant(@Param("participantId") Long participantId);

    @Query("""
            select a from ParticipantAnswer a
            left join fetch a.selectedOption
            where a.participant.session.id = :sessionId and a.question.id = :questionId
            """)
    List<ParticipantAnswer> findBySessionAndQuestion(@Param("sessionId") Long sessionId,
                                                     @Param("questionId") Long questionId);
}
