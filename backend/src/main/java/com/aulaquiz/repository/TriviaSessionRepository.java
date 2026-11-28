package com.aulaquiz.repository;

import com.aulaquiz.entity.SessionMode;
import com.aulaquiz.entity.SessionStatus;
import com.aulaquiz.entity.TriviaSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TriviaSessionRepository extends JpaRepository<TriviaSession, Long> {

    Optional<TriviaSession> findByJoinCodeAndModeAndStatusIn(String joinCode, SessionMode mode,
                                                             Collection<SessionStatus> statuses);

    boolean existsByJoinCode(String joinCode);

    boolean existsByTrivia_Id(Long triviaId);

    boolean existsByTrivia_IdAndModeAndStatusIn(Long triviaId, SessionMode mode, Collection<SessionStatus> statuses);

    long countByMode(SessionMode mode);

    @Query("""
            select s from TriviaSession s
            join fetch s.trivia t
            join fetch s.host
            where t.owner.id = :ownerId
            order by s.createdAt desc
            """)
    List<TriviaSession> findByTriviaOwner(@Param("ownerId") Long ownerId);

    @Query("select count(s) from TriviaSession s where s.trivia.owner.id = :ownerId and s.status = 'FINISHED'")
    long countFinishedByTriviaOwner(@Param("ownerId") Long ownerId);
}
