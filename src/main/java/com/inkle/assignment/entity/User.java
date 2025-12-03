package com.inkle.assignment.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.util.HashSet;
import java.util.Set;

@Entity
@Data
@Table(name = "users") 
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(nullable = false)
    private String password;

    private String profilePictureUrl; // Cloudinary URL

    @Enumerated(EnumType.STRING)
    private Role role; // USER, ADMIN, OWNER

    // Logic for Blocking: "Who have I blocked?"
    @ElementCollection
    @CollectionTable(name = "user_blocks", joinColumns = @JoinColumn(name = "blocker_id"))
    @Column(name = "blocked_user_id")
    private Set<Long> blockedUserIds;

    @ElementCollection
    @CollectionTable(name = "user_follows", joinColumns = @JoinColumn(name = "follower_id"))
    @Column(name = "followed_user_id")
    private Set<Long> followingUserIds = new HashSet<>(); 

    public enum Role {
        USER, ADMIN, OWNER
    }
}