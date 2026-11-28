package com.aulaquiz.repository;

import com.aulaquiz.entity.SessionMode;
import com.aulaquiz.entity.SessionParticipant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface SessionParticipantRepository extends JpaRepository<SessionParticipant, Long> {

    Optional<SessionParticipant> findBySession_IdAndUser_Id(Long sessionId, Long userId);

    boolean existsBySession_IdAndUser_Id(Long sessionId, Long userId);

    @Query("""
            select p from SessionParticipant p join fetch p.user
            where p.session.id = :sessionId
            order by p.score desc, p.joinedAt asc
            """)
    List<SessionParticipant> findBySessionOrdered(@Param("sessionId") Long sessionId);

    long countBySession_Id(Long sessionId);

    @Query("""
            select p from SessionParticipant p
            where p.user.id = :userId and p.session.trivia.id = :triviaId
              and p.session.mode = :mode and p.finishedAt is null
            order by p.joinedAt desc
            """)
    List<SessionParticipant> findUnfinished(@Param("userId") Long userId, @Param("triviaId") Long triviaId,
                                            @Param("mode") SessionMode mode);

    @Query("select p.session.id, count(p) from SessionParticipant p where p.session.id in :ids group by p.session.id")
    List<Object[]> countBySessionIds(@Param("ids") Collection<Long> ids);
}
