package com.aulaquiz.repository;

import com.aulaquiz.entity.Result;
import com.aulaquiz.entity.SessionMode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ResultRepository extends JpaRepository<Result, Long> {

    @Query("""
            select r from Result r
            join fetch r.trivia t
            left join fetch t.category
            join fetch r.session
            where r.user.id = :userId
            order by r.completedAt desc
            """)
    List<Result> findByUserWithTrivia(@Param("userId") Long userId);

    @Query("""
            select r from Result r
            join fetch r.user
            join fetch r.participant
            where r.session.id = :sessionId
            order by r.score desc, r.completedAt asc
            """)
    List<Result> findBySessionOrdered(@Param("sessionId") Long sessionId);

    Optional<Result> findByParticipant_Id(Long participantId);

    boolean existsByUser_IdAndTrivia_IdAndSession_Mode(Long userId, Long triviaId, SessionMode mode);

    @Query("select distinct r.trivia.id from Result r where r.user.id = :userId and r.session.mode = :mode")
    List<Long> findCompletedTriviaIds(@Param("userId") Long userId, @Param("mode") SessionMode mode);

    long countByUser_Id(Long userId);

    @Query("select coalesce(avg(r.percentage), 0) from Result r where r.user.id = :userId")
    Double averagePercentageByUser(@Param("userId") Long userId);

    @Query("select coalesce(max(r.score), 0) from Result r where r.user.id = :userId")
    Integer maxScoreByUser(@Param("userId") Long userId);

    @Query("select coalesce(sum(r.score), 0) from Result r where r.user.id = :userId")
    Long totalScoreByUser(@Param("userId") Long userId);

    @Query("select count(r) from Result r where r.trivia.owner.id = :ownerId")
    long countByTriviaOwner(@Param("ownerId") Long ownerId);

    @Query("select coalesce(avg(r.percentage), 0) from Result r where r.trivia.owner.id = :ownerId")
    Double averagePercentageByTriviaOwner(@Param("ownerId") Long ownerId);

    @Query("select count(distinct r.user.id) from Result r where r.trivia.owner.id = :ownerId")
    long countDistinctStudentsByTriviaOwner(@Param("ownerId") Long ownerId);

    @Query("select coalesce(avg(r.percentage), 0) from Result r")
    Double averagePercentage();

    @Query("select r.session.id, avg(r.percentage) from Result r where r.session.id in :ids group by r.session.id")
    List<Object[]> averagePercentageBySessionIds(@Param("ids") java.util.Collection<Long> ids);
}
