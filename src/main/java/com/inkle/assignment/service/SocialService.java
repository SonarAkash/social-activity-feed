package com.inkle.assignment.service;

import com.inkle.assignment.entity.*;
import com.inkle.assignment.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class SocialService {

    @Autowired
    private UserRepository userRepo;
    @Autowired
    private PostRepository postRepo;
    @Autowired
    private ActivityLogRepository activityRepo;

    public List<ActivityLog> getGlobalFeed(User currentUser) {
        List<ActivityLog> allActivities = activityRepo.findTop100ByOrderByTimestampDesc();

        if (currentUser == null)
            return allActivities; 

        return allActivities.stream()
                .filter(activity -> {
                    User actor = activity.getActor();

                    // Rule : Don't show activities from people I blocked
                    boolean iBlockedThem = currentUser.getBlockedUserIds().contains(actor.getId());


                    return !iBlockedThem;
                })
                .collect(Collectors.toList());
    }


    @Transactional
    public Post createPost(User user, String content, String imageUrl) {
        Post post = new Post();
        post.setAuthor(user);
        post.setContent(content);
        post.setImageUrl(imageUrl);
        postRepo.save(post);

        logActivity(user, "POST", user.getUsername() + " made a post", post);

        return post;
    }

   @Transactional
    public void followUser(User follower, Long targetUserId) {
        if (follower.getFollowingUserIds().contains(targetUserId)) {
            return; // Already following
        }

        follower.getFollowingUserIds().add(targetUserId);
        userRepo.save(follower);

        User target = userRepo.findById(targetUserId).orElseThrow();
        logActivity(follower, "FOLLOW", follower.getUsername() + " followed " + target.getUsername(), null);
    }

    @Transactional
    public void likePost(User liker, Long postId) {
        Post post = postRepo.findById(postId).orElseThrow();
        
        // Did I already like this?
        boolean alreadyLiked = activityRepo.existsByActorAndActionTypeAndTargetPost(liker, "LIKE", post);
        
        if (alreadyLiked) {
             return; 
        }

        User author = post.getAuthor();
        logActivity(liker, "LIKE", liker.getUsername() + " liked " + author.getUsername() + "'s post", post);
    }

    @Transactional
    public void blockUser(User blocker, Long userToBlockId) {
        blocker.getBlockedUserIds().add(userToBlockId);
        userRepo.save(blocker);
        
    }

    private void logActivity(User actor, String type, String description, Post targetPost) {
        ActivityLog log = new ActivityLog();
        log.setActor(actor);
        log.setActionType(type);
        log.setDescription(description);
        log.setTargetPost(targetPost);
        activityRepo.save(log);
    }


    @Transactional 
    public void deletePost(Long postId, User requester) {
        Post post = postRepo.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found"));

        if (requester.getRole() == User.Role.ADMIN && post.getAuthor().getRole() == User.Role.OWNER) {
            throw new RuntimeException("Admins cannot delete Owner's posts!");
        }
        activityRepo.deleteByTargetPost(post);

        postRepo.delete(post);
    }


    @Transactional
    public void deleteUser(Long userId, User requester) {
        User userToDelete = userRepo.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (requester.getRole() == User.Role.ADMIN && userToDelete.getRole() == User.Role.OWNER) {
            throw new RuntimeException("Admins cannot delete the Owner!");
        }

      
        List<Post> userPosts = postRepo.findAll().stream()
                .filter(p -> p.getAuthor().getId().equals(userId))
                .collect(Collectors.toList());

        for (Post p : userPosts) {
            deletePost(p.getId(), requester); 
        }

        activityRepo.deleteByActor(userToDelete);

        userRepo.delete(userToDelete);
    }

    @Transactional
    public void toggleAdminRole(Long userId, User.Role newRole) {
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setRole(newRole);
        userRepo.save(user);
    }

    public Post getPost(Long postId) {
        return postRepo.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found"));
    }
}