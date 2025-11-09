// frontend/src/services/activityService.js
import { api } from './api'

export const activityService = {
  // Track quiz creation
  trackQuizCreated: async (quizData) => {
    try {
      await api.post('/activities', {
        type: 'quiz_created',
        description: `Created quiz: "${quizData.title}" for ${quizData.class} - ${quizData.subject}`,
        metadata: {
          quizId: quizData.id,
          title: quizData.title,
          subject: quizData.subject,
          class: quizData.class,
          difficulty: quizData.difficulty,
          numberOfQuestions: quizData.numberOfQuestions,
          timer: quizData.timer
        }
      })
    } catch (error) {
      console.error('Failed to track quiz creation:', error)
    }
  },

  // Track quiz deletion
  trackQuizDeleted: async (quizData) => {
    try {
      await api.post('/activities', {
        type: 'quiz_deleted',
        description: `Deleted quiz: "${quizData.title}"`,
        metadata: {
          quizId: quizData.id,
          title: quizData.title,
          subject: quizData.subject,
          class: quizData.class
        }
      })
    } catch (error) {
      console.error('Failed to track quiz deletion:', error)
    }
  },

  // Track quiz publishing
  trackQuizPublished: async (quizData) => {
    try {
      await api.post('/activities', {
        type: 'quiz_published',
        description: `Published quiz: "${quizData.title}" to student portal`,
        metadata: {
          quizId: quizData.id,
          title: quizData.title,
          subject: quizData.subject,
          class: quizData.class
        }
      })
    } catch (error) {
      console.error('Failed to track quiz publishing:', error)
    }
  },

  // Track quiz unpublishing
  trackQuizUnpublished: async (quizData) => {
    try {
      await api.post('/activities', {
        type: 'quiz_unpublished',
        description: `Unpublished quiz: "${quizData.title}" from student portal`,
        metadata: {
          quizId: quizData.id,
          title: quizData.title,
          subject: quizData.subject,
          class: quizData.class
        }
      })
    } catch (error) {
      console.error('Failed to track quiz unpublishing:', error)
    }
  },

  // Track study material upload
  trackMaterialUploaded: async (materialData) => {
    try {
      await api.post('/activities', {
        type: 'material_uploaded',
        description: `Uploaded study material: "${materialData.title}"`,
        metadata: {
          materialId: materialData.id,
          title: materialData.title,
          subject: materialData.subject,
          size: materialData.size
        }
      })
    } catch (error) {
      console.error('Failed to track material upload:', error)
    }
  },

  // Track study material deletion
  trackMaterialDeleted: async (materialData) => {
    try {
      await api.post('/activities', {
        type: 'material_deleted',
        description: `Deleted study material: "${materialData.title}"`,
        metadata: {
          materialId: materialData.id,
          title: materialData.title,
          subject: materialData.subject
        }
      })
    } catch (error) {
      console.error('Failed to track material deletion:', error)
    }
  },

  // Get all activities
  getActivities: async (filters = {}) => {
    try {
      const response = await api.get('/activities', { params: filters })
      return response.data
    } catch (error) {
      console.error('Failed to fetch activities:', error)
      return { data: [] }
    }
  },

  // Get quiz-specific activities
  getQuizActivities: async (quizId) => {
    try {
      const response = await api.get(`/activities/quiz/${quizId}`)
      return response.data
    } catch (error) {
      console.error('Failed to fetch quiz activities:', error)
      return { data: [] }
    }
  }
}
