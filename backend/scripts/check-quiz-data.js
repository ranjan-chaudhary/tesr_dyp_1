const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkQuizData() {
  try {
    console.log('🔍 Checking quiz data in database...');

    // Get all quizzes
    const quizzes = await prisma.quiz.findMany({
      include: {
        teacher: {
          include: { user: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    console.log(`Found ${quizzes.length} quizzes in database`);

    for (const quiz of quizzes) {
      console.log(`\n📝 Quiz: ${quiz.title}`);
      console.log(`   ID: ${quiz.id}`);
      console.log(`   Subject: ${quiz.subject}`);
      console.log(`   Class: ${quiz.class}`);
      console.log(`   Status: ${quiz.status}`);
      console.log(`   Number of Questions: ${quiz.numberOfQuestions}`);
      console.log(`   Created: ${quiz.createdAt}`);
      console.log(`   Teacher: ${quiz.teacher?.user?.name || 'Unknown'}`);
      
      // Check questions data
      if (quiz.questions) {
        console.log(`   Questions Type: ${typeof quiz.questions}`);
        if (Array.isArray(quiz.questions)) {
          console.log(`   Questions Count: ${quiz.questions.length}`);
          if (quiz.questions.length > 0) {
            console.log(`   First Question: ${JSON.stringify(quiz.questions[0], null, 2)}`);
          }
        } else {
          console.log(`   Questions Data: ${JSON.stringify(quiz.questions, null, 2)}`);
        }
      } else {
        console.log(`   Questions: null/undefined`);
      }
    }

  } catch (error) {
    console.error('❌ Error checking quiz data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkQuizData();
