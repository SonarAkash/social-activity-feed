package com.inkle.assignment.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Data
public class ActivityLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Who did the action?
    @ManyToOne
    @JoinColumn(name = "actor_id")
    private User actor;

    // "Alice posted", "Bob liked", "Charlie followed"
    private String actionType;

    // "Alice posted a new photo"
    private String description;

    @ManyToOne
    @JoinColumn(name = "target_post_id")
    private Post targetPost;

    private LocalDateTime timestamp = LocalDateTime.now();
}