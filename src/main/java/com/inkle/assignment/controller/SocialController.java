package com.inkle.assignment.controller;

import com.inkle.assignment.entity.*;
import com.inkle.assignment.repository.UserRepository;
import com.inkle.assignment.service.ImageService;
import com.inkle.assignment.service.SocialService;

import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class SocialController {

    @Autowired
    private SocialService socialService;
    @Autowired
    private UserRepository userRepo;
    @Autowired
    private ImageService imageService;

    
    @GetMapping("/feed")
    public List<ActivityLog> getFeed(@AuthenticationPrincipal UserDetails userDetails) {
        User currentUser = userRepo.findByUsername(userDetails.getUsername()).orElseThrow();
        return socialService.getGlobalFeed(currentUser);
    }

    
    @PostMapping(value = "/post", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Post createPost(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam("content") String content,
            @RequestParam(value = "file", required = false) MultipartFile file) {
        User currentUser = userRepo.findByUsername(userDetails.getUsername()).orElseThrow();

        String imageUrl = null;
        if (file != null && !file.isEmpty()) {
            imageUrl = imageService.uploadImage(file);
        }

        return socialService.createPost(currentUser, content, imageUrl);
    }

   
    @PostMapping("/follow/{userId}")
    public ResponseEntity<?> followUser(@AuthenticationPrincipal UserDetails userDetails, @PathVariable Long userId) {
        User currentUser = userRepo.findByUsername(userDetails.getUsername()).orElseThrow();
        socialService.followUser(currentUser, userId);
        return ResponseEntity.ok("Followed successfully");
    }

    @PostMapping("/like/{postId}")
    public ResponseEntity<?> likePost(@AuthenticationPrincipal UserDetails userDetails, @PathVariable Long postId) {
        User currentUser = userRepo.findByUsername(userDetails.getUsername()).orElseThrow();
        socialService.likePost(currentUser, postId);
        return ResponseEntity.ok("Liked successfully");
    }

   
    @PostMapping("/block/{userId}")
    public ResponseEntity<?> blockUser(@AuthenticationPrincipal UserDetails userDetails, @PathVariable Long userId) {
        User currentUser = userRepo.findByUsername(userDetails.getUsername()).orElseThrow();
        socialService.blockUser(currentUser, userId);
        return ResponseEntity.ok("User blocked. You will no longer see their activities.");
    }



    @DeleteMapping("/admin/delete-user/{userId}")
    public ResponseEntity<?> deleteUser(@AuthenticationPrincipal UserDetails userDetails, @PathVariable Long userId) {
        User currentUser = userRepo.findByUsername(userDetails.getUsername()).orElseThrow();
        
        try {
            socialService.deleteUser(userId, currentUser); 
            return ResponseEntity.ok("User deleted successfully.");
        } catch (RuntimeException e) {
            return ResponseEntity.status(403).body(e.getMessage());
        }
    }

    @DeleteMapping("/admin/delete-post/{postId}")
    public ResponseEntity<?> deletePost(@AuthenticationPrincipal UserDetails userDetails, @PathVariable Long postId) {
        User currentUser = userRepo.findByUsername(userDetails.getUsername()).orElseThrow();

        try {
            socialService.deletePost(postId, currentUser); 
            return ResponseEntity.ok("Post deleted successfully.");
        } catch (RuntimeException e) {
            return ResponseEntity.status(403).body(e.getMessage());
        }
    }

    //  (OWNER ONLY)
    @PutMapping("/admin/promote/{userId}")
    public ResponseEntity<?> promoteToAdmin(@AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long userId) {
        User currentUser = userRepo.findByUsername(userDetails.getUsername()).orElseThrow();

        if (currentUser.getRole() != User.Role.OWNER) {
            return ResponseEntity.status(403).body("Only Owners can promote Admins.");
        }

        socialService.toggleAdminRole(userId, User.Role.ADMIN);
        return ResponseEntity.ok("User promoted to Admin.");
    }

    // (OWNER ONLY)
    @PutMapping("/admin/demote/{userId}")
    public ResponseEntity<?> revokeAdmin(@AuthenticationPrincipal UserDetails userDetails, @PathVariable Long userId) {
        User currentUser = userRepo.findByUsername(userDetails.getUsername()).orElseThrow();

        if (currentUser.getRole() != User.Role.OWNER) {
            return ResponseEntity.status(403).body("Only Owners can demote Admins.");
        }

        socialService.toggleAdminRole(userId, User.Role.USER);
        return ResponseEntity.ok("Admin privileges revoked. User is now standard.");
    }

    
    @GetMapping("/admin/users")
    public ResponseEntity<List<User>> getAllUsers(@AuthenticationPrincipal UserDetails userDetails) {
        User currentUser = userRepo.findByUsername(userDetails.getUsername()).orElseThrow();

        if (currentUser.getRole() == User.Role.USER) {
            return ResponseEntity.status(403).build();
        }

        List<User> users = userRepo.findAll();
        List<User> filteredUsers = users.stream()
                .filter(user -> !user.getUsername().equals(currentUser.getUsername()))
                .collect(Collectors.toList());

        filteredUsers.forEach(u -> u.setPassword("HIDDEN"));

        return ResponseEntity.ok(filteredUsers);
    }

    @GetMapping("/post/{postId}")
    public ResponseEntity<Post> getPostById(@PathVariable Long postId) {
        try {
            return ResponseEntity.ok(socialService.getPost(postId));
        } catch (Exception e) {
            return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(null);
        }
    }

    @GetMapping("/search")
    public ResponseEntity<List<User>> searchUsers(@RequestParam("q") String query) {
        if (query == null || query.trim().isEmpty()) {
            return ResponseEntity.ok(List.of());
        }
        List<User> users = userRepo.findByUsernameContainingIgnoreCase(query);
        users.forEach(u -> u.setPassword("HIDDEN"));
        return ResponseEntity.ok(users);
    }
}