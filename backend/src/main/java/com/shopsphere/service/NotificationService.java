package com.shopsphere.service;

import com.shopsphere.dto.Dtos.NotificationDto;
import com.shopsphere.entity.Notification;
import com.shopsphere.entity.User;
import com.shopsphere.exception.ApiException;
import com.shopsphere.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {
    private final NotificationRepository repo;

    public NotificationService(NotificationRepository repo) {
        this.repo = repo;
    }

    @Transactional
    public void create(User user, String title, String message, String type, String link) {
        Notification n = new Notification();
        n.setUser(user);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type);
        n.setLink(link);
        n.setRead(false);
        repo.save(n);
    }

    public List<NotificationDto> listForUser(Long userId) {
        return repo.findTop30ByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(n -> new NotificationDto(n.getId(), n.getTitle(), n.getMessage(),
                        n.getType(), n.isRead(), n.getLink(), n.getCreatedAt()))
                .toList();
    }

    public long unreadCount(Long userId) {
        return repo.countByUserIdAndIsReadFalse(userId);
    }

    @Transactional
    public void markRead(Long userId, Long id) {
        Notification n = repo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Notification not found"));
        if (!n.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("Not authorized");
        }
        n.setRead(true);
        repo.save(n);
    }

    @Transactional
    public void markAllRead(Long userId) {
        repo.markAllReadForUser(userId);
    }
}
