import { PrismaClient, Difficulty } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database with mock problems...')

  // Clean existing problems
  await prisma.problem.deleteMany({})

  const p1 = await prisma.problem.create({
    data: {
      title: 'Two Sum',
      description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
      input_format: 'The first line contains an integer n. The second line contains n integers. The third line contains the target.',
      output_format: 'Print two integers separated by a space, the indices.',
      constraints: '2 <= n <= 10^4\n-10^9 <= nums[i] <= 10^9',
      difficulty: Difficulty.EASY,
      tags: ['array', 'hash-table'],
      time_limit_ms: 1000,
      memory_limit_mb: 256,
      supported_languages: ['cpp', 'python', 'java', 'javascript'],
      testCases: {
        create: [
          {
            input: '4\n2 7 11 15\n9',
            expected_output: '0 1',
            is_sample: true,
          },
          {
            input: '3\n3 2 4\n6',
            expected_output: '1 2',
            is_sample: false,
          },
        ],
      },
    },
  })

  const p2 = await prisma.problem.create({
    data: {
      title: 'Reverse String',
      description: 'Write a function that reverses a string.',
      input_format: 'A single string s.',
      output_format: 'The reversed string.',
      constraints: '1 <= s.length <= 10^5',
      difficulty: Difficulty.EASY,
      tags: ['string', 'two-pointers'],
      time_limit_ms: 1000,
      memory_limit_mb: 256,
      supported_languages: ['cpp', 'python', 'java', 'javascript'],
      testCases: {
        create: [
          {
            input: 'hello',
            expected_output: 'olleh',
            is_sample: true,
          },
          {
            input: 'CodeArena',
            expected_output: 'anerAedoC',
            is_sample: false,
          },
        ],
      },
    },
  })

  const p3 = await prisma.problem.create({
    data: {
      title: 'Merge K Sorted Lists',
      description: 'You are given an array of k linked-lists lists, each linked-list is sorted in ascending order. Merge all the linked-lists into one sorted linked-list and return it.',
      input_format: 'The first line contains k. Then k blocks follow, each containing length and elements of the list.',
      output_format: 'The merged sorted list elements separated by space.',
      constraints: '0 <= k <= 10^4',
      difficulty: Difficulty.HARD,
      tags: ['linked-list', 'divide-and-conquer', 'heap'],
      time_limit_ms: 2000,
      memory_limit_mb: 256,
      supported_languages: ['cpp', 'python', 'java', 'javascript'],
      testCases: {
        create: [
          {
            input: '3\n3\n1 4 5\n3\n1 3 4\n2\n2 6',
            expected_output: '1 1 2 3 4 4 5 6',
            is_sample: true,
          },
        ],
      },
    },
  })

  console.log('Seeded 3 mock problems successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
