'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { AlertCircle } from 'lucide-react'
import { BookOpen, Microscope, Globe, Trophy, Gamepad2, Zap } from 'lucide-react'

const CATEGORIES = [
  { id: 'science', name: 'Science', icon: Microscope, color: 'from-blue-500 to-blue-600' },
  { id: 'history', name: 'History', icon: BookOpen, color: 'from-amber-500 to-amber-600' },
  { id: 'geography', name: 'Geography', icon: Globe, color: 'from-green-500 to-green-600' },
  { id: 'sports', name: 'Sports', icon: Trophy, color: 'from-red-500 to-red-600' },
  { id: 'entertainment', name: 'Entertainment', icon: Gamepad2, color: 'from-pink-500 to-pink-600' },
  { id: 'technology', name: 'Technology', icon: Zap, color: 'from-purple-500 to-purple-600' },
]

const DIFFICULTY_LEVELS = ['Easy', 'Medium', 'Hard']
const QUESTION_COUNTS = [5, 10, 15, 20]

interface QuizState {
  action: string
  session_id: string
  category: string
  difficulty: string
  total_questions: number
  current_question?: {
    number: number
    text: string
    options: Record<string, string>
  }
}

interface AnswerResponse {
  action: string
  question_number: number
  user_answer: string
  correct_answer: string
  is_correct: boolean
  feedback: {
    status: string
    explanation: string
    fun_fact?: string
  }
  next_question?: {
    number: number
    text: string
    options: Record<string, string>
  }
}

interface FinalResults {
  action: string
  final_score: {
    correct: number
    total: number
    percentage: number
    grade: string
  }
  statistics: {
    questions_attempted: number
    correct_answers: number
    incorrect_answers: number
    accuracy_percentage: number
  }
  performance_summary: string
  areas_of_strength: string[]
  areas_to_improve: string[]
  encouragement: string
}

export default function HomePage() {
  const [screen, setScreen] = useState<'setup' | 'quiz' | 'results'>('setup')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedDifficulty, setSelectedDifficulty] = useState('Medium')
  const [selectedCount, setSelectedCount] = useState('10')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Quiz state
  const [quizState, setQuizState] = useState<QuizState | null>(null)
  const [currentScore, setCurrentScore] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState('')
  const [feedbackShown, setFeedbackShown] = useState(false)
  const [feedback, setFeedback] = useState<AnswerResponse | null>(null)

  // Results state
  const [results, setResults] = useState<FinalResults | null>(null)

  const startQuiz = async () => {
    if (!selectedCategory) {
      setError('Please select a category')
      return
    }

    setError('')
    setLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Start a new quiz with the following parameters:
          - Category: ${selectedCategory}
          - Difficulty: ${selectedDifficulty}
          - Number of questions: ${selectedCount}`,
          agent_id: '6931b2868691a38cc48bb355',
          session_id: `quiz_${Date.now()}`,
        }),
      })

      const data = await response.json()

      if (data.success && data.response?.result?.action === 'quiz_started') {
        const quizData = data.response.result
        setQuizState(quizData)
        setCurrentScore(0)
        setSelectedAnswer('')
        setFeedbackShown(false)
        setScreen('quiz')
      } else {
        setError('Failed to start quiz. Please try again.')
      }
    } catch (err) {
      setError('Error starting quiz. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const submitAnswer = async () => {
    if (!selectedAnswer || !quizState) return

    setLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Evaluate this quiz answer:
          - Session ID: ${quizState.session_id}
          - Question Number: ${quizState.current_question?.number}
          - Category: ${quizState.category}
          - Difficulty: ${quizState.difficulty}
          - User Answer: ${selectedAnswer}
          - Total Questions: ${quizState.total_questions}`,
          agent_id: '6931b2868691a38cc48bb355',
          session_id: quizState.session_id,
        }),
      })

      const data = await response.json()

      if (data.success) {
        const responseData = data.response.result
        setFeedback(responseData)

        if (responseData.is_correct) {
          setCurrentScore(prev => prev + 1)
        }

        if (responseData.action === 'quiz_completed') {
          setResults(responseData)
          setScreen('results')
        } else if (responseData.next_question) {
          setFeedbackShown(true)
        }
      } else {
        setError('Error submitting answer. Please try again.')
      }
    } catch (err) {
      setError('Error submitting answer. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const nextQuestion = () => {
    if (feedback?.next_question && quizState) {
      setQuizState({
        ...quizState,
        current_question: feedback.next_question,
      })
      setSelectedAnswer('')
      setFeedbackShown(false)
      setFeedback(null)
    }
  }

  const resetQuiz = () => {
    setScreen('setup')
    setSelectedCategory('')
    setSelectedDifficulty('Medium')
    setSelectedCount('10')
    setQuizState(null)
    setCurrentScore(0)
    setSelectedAnswer('')
    setFeedbackShown(false)
    setFeedback(null)
    setResults(null)
    setError('')
  }

  const retryQuiz = async () => {
    setSelectedDifficulty('Medium')
    setSelectedCount('10')
    setScreen('setup')
    setQuizState(null)
    setCurrentScore(0)
    setSelectedAnswer('')
    setFeedbackShown(false)
    setFeedback(null)
    setResults(null)
    setError('')
  }

  // Quiz Setup Screen
  if (screen === 'setup') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-blue-900 p-6 flex items-center justify-center">
        <div className="w-full max-w-4xl">
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-white mb-2">QuizMaster Pro</h1>
            <p className="text-purple-200 text-lg">Test your knowledge across amazing categories</p>
          </div>

          {error && (
            <Card className="mb-6 border-red-500 bg-red-50">
              <CardContent className="flex items-center gap-3 pt-6">
                <AlertCircle className="h-5 w-5 text-red-600" />
                <p className="text-red-700">{error}</p>
              </CardContent>
            </Card>
          )}

          <Card className="bg-white border-0 shadow-lg mb-8">
            <CardHeader className="bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-t-lg">
              <CardTitle>Select a Category</CardTitle>
              <CardDescription className="text-purple-100">Choose what you'd like to be quizzed on</CardDescription>
            </CardHeader>
            <CardContent className="pt-8">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
                {CATEGORIES.map(category => {
                  const IconComponent = category.icon
                  return (
                    <button
                      key={category.id}
                      onClick={() => {
                        setSelectedCategory(category.name)
                        setError('')
                      }}
                      className={`p-4 rounded-lg border-2 transition-all transform hover:scale-105 ${
                        selectedCategory === category.name
                          ? `border-purple-600 bg-gradient-to-br ${category.color} text-white shadow-lg`
                          : 'border-gray-200 bg-white text-gray-800 hover:border-purple-300'
                      }`}
                    >
                      <IconComponent className="h-8 w-8 mx-auto mb-2" />
                      <p className="font-semibold text-sm">{category.name}</p>
                    </button>
                  )
                })}
              </div>

              <div className="grid md:grid-cols-2 gap-6 mb-8">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">Difficulty Level</label>
                  <div className="flex gap-2">
                    {DIFFICULTY_LEVELS.map(level => (
                      <button
                        key={level}
                        onClick={() => setSelectedDifficulty(level)}
                        className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
                          selectedDifficulty === level
                            ? 'bg-purple-600 text-white shadow-lg'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">Number of Questions</label>
                  <Select value={selectedCount} onValueChange={setSelectedCount}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {QUESTION_COUNTS.map(count => (
                        <SelectItem key={count} value={count.toString()}>
                          {count} Questions
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                onClick={startQuiz}
                disabled={loading || !selectedCategory}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-6 text-lg font-semibold hover:from-purple-700 hover:to-blue-700 disabled:opacity-50"
              >
                {loading ? 'Starting Quiz...' : 'Start Quiz'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Active Quiz Screen
  if (screen === 'quiz' && quizState?.current_question) {
    const progressPercent = ((quizState.current_question.number - 1) / quizState.total_questions) * 100
    const options = quizState.current_question.options

    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-blue-900 p-6 flex items-center justify-center">
        <div className="w-full max-w-2xl">
          <Card className="bg-white border-0 shadow-2xl">
            <CardHeader className="bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-t-lg pb-4">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-purple-100 text-sm">Question {quizState.current_question.number} of {quizState.total_questions}</p>
                  <CardTitle className="text-white mt-1">{quizState.category} - {quizState.difficulty}</CardTitle>
                </div>
                <Badge className="bg-white text-purple-600 text-lg px-3 py-1">
                  {currentScore}/{quizState.current_question.number}
                </Badge>
              </div>
              <Progress value={progressPercent} className="bg-purple-400" />
            </CardHeader>

            <CardContent className="pt-8">
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-8">{quizState.current_question.text}</h2>

                {!feedbackShown ? (
                  <div className="space-y-3">
                    {Object.entries(options).map(([key, value]) => (
                      <button
                        key={key}
                        onClick={() => {
                          setSelectedAnswer(key)
                          setError('')
                        }}
                        className={`w-full p-4 text-left rounded-lg border-2 font-medium transition-all ${
                          selectedAnswer === key
                            ? 'border-purple-600 bg-purple-50 text-purple-900'
                            : 'border-gray-200 bg-gray-50 text-gray-900 hover:border-purple-300 hover:bg-gray-100'
                        }`}
                      >
                        <span className="font-bold text-lg mr-3">{key}.</span>
                        {value}
                      </button>
                    ))}
                  </div>
                ) : feedback ? (
                  <div className={`p-6 rounded-lg mb-6 ${
                    feedback.is_correct
                      ? 'bg-green-50 border-2 border-green-300'
                      : 'bg-red-50 border-2 border-red-300'
                  }`}>
                    <p className={`font-bold text-lg mb-2 ${
                      feedback.is_correct ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {feedback.feedback.status}
                    </p>
                    <p className="text-gray-800 mb-3">{feedback.feedback.explanation}</p>
                    {feedback.feedback.fun_fact && (
                      <p className="text-sm text-gray-600 italic">Fun fact: {feedback.feedback.fun_fact}</p>
                    )}
                    {!feedback.is_correct && (
                      <p className="text-sm text-gray-700 mt-3 font-semibold">
                        Correct answer: <span className="text-blue-600">{feedback.correct_answer}</span>
                      </p>
                    )}
                  </div>
                ) : null}

                {error && (
                  <Card className="mt-6 border-red-500 bg-red-50">
                    <CardContent className="flex items-center gap-3 pt-6">
                      <AlertCircle className="h-5 w-5 text-red-600" />
                      <p className="text-red-700">{error}</p>
                    </CardContent>
                  </Card>
                )}
              </div>

              <div className="flex gap-4">
                {!feedbackShown ? (
                  <Button
                    onClick={submitAnswer}
                    disabled={!selectedAnswer || loading}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 text-white py-6 text-lg font-semibold hover:from-purple-700 hover:to-blue-700 disabled:opacity-50"
                  >
                    {loading ? 'Checking...' : 'Submit Answer'}
                  </Button>
                ) : (
                  <Button
                    onClick={nextQuestion}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 text-white py-6 text-lg font-semibold hover:from-purple-700 hover:to-blue-700"
                  >
                    {feedback?.next_question ? 'Next Question' : 'View Results'}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Results Screen
  if (screen === 'results' && results) {
    const gradeColor = {
      A: 'text-green-600',
      B: 'text-blue-600',
      C: 'text-yellow-600',
      D: 'text-orange-600',
      F: 'text-red-600',
    }[results.final_score.grade] || 'text-gray-600'

    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-blue-900 p-6 flex items-center justify-center">
        <div className="w-full max-w-2xl">
          <Card className="bg-white border-0 shadow-2xl overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-t-lg pb-8">
              <CardTitle className="text-3xl text-center mb-4">Quiz Complete!</CardTitle>
              <div className="text-center">
                <p className="text-purple-100 mb-3">{quizState?.category} Quiz</p>
                <div className="inline-block">
                  <div className={`text-6xl font-bold ${gradeColor} mb-2`}>
                    {results.final_score.percentage}%
                  </div>
                  <Badge className={`text-xl px-4 py-1 ${
                    results.final_score.grade === 'A' ? 'bg-green-400' :
                    results.final_score.grade === 'B' ? 'bg-blue-400' :
                    results.final_score.grade === 'C' ? 'bg-yellow-400' :
                    results.final_score.grade === 'D' ? 'bg-orange-400' :
                    'bg-red-400'
                  }`}>
                    Grade: {results.final_score.grade}
                  </Badge>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-8">
              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="text-gray-600 text-sm font-medium">Correct</p>
                    <p className="text-2xl font-bold text-blue-600">{results.final_score.correct}</p>
                  </div>
                  <div className="bg-red-50 p-4 rounded-lg">
                    <p className="text-gray-600 text-sm font-medium">Incorrect</p>
                    <p className="text-2xl font-bold text-red-600">{results.statistics.incorrect_answers}</p>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <p className="text-gray-600 text-sm font-medium">Total</p>
                    <p className="text-2xl font-bold text-purple-600">{results.final_score.total}</p>
                  </div>
                </div>

                <div className="border-t pt-6">
                  <p className="text-gray-800 font-semibold mb-3 text-center text-lg">
                    {results.performance_summary}
                  </p>
                  <p className="text-center text-purple-600 font-medium italic">
                    {results.encouragement}
                  </p>
                </div>

                {results.areas_of_strength.length > 0 && (
                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <p className="font-semibold text-green-900 mb-2">Strengths</p>
                    <div className="flex flex-wrap gap-2">
                      {results.areas_of_strength.map(area => (
                        <Badge key={area} className="bg-green-200 text-green-900">{area}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {results.areas_to_improve.length > 0 && (
                  <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                    <p className="font-semibold text-yellow-900 mb-2">Areas to Improve</p>
                    <div className="flex flex-wrap gap-2">
                      {results.areas_to_improve.map(area => (
                        <Badge key={area} className="bg-yellow-200 text-yellow-900">{area}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-4 pt-4">
                  <Button
                    onClick={retryQuiz}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 text-white py-6 font-semibold hover:from-purple-700 hover:to-blue-700"
                  >
                    Try Another Quiz
                  </Button>
                  <Button
                    onClick={resetQuiz}
                    variant="outline"
                    className="flex-1 py-6 font-semibold"
                  >
                    Home
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return null
}
