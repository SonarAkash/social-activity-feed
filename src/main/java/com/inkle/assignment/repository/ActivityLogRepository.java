package com.inkle.assignment.repository;

import com.inkle.assignment.entity.ActivityLog;
import com.inkle.assignment.entity.Post;
import com.inkle.assignment.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {
    List<ActivityLog> findTop100ByOrderByTimestampDesc();

    void deleteByTargetPost(Post targetPost);

    void deleteByActor(User actor);

    boolean existsByActorAndActionTypeAndTargetPost(User actor, String actionType, Post targetPost);
}