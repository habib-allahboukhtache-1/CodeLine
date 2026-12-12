import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { randomUUID } from 'crypto';

dotenv.config({ path: '.env' });

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing env variables");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
  console.log("Seeding database...");

  // Insert Problem 1: Two Sum
  const p1 = {
    id: randomUUID(),
    title: 'Two Sum',
    description: 'Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`. You may assume that each input would have exactly one solution, and you may not use the same element twice.',
    input_format: 'First line contains an integer N. Second line contains N integers representing nums. Third line contains the target.',
    output_format: 'A single line with two space-separated integers representing the indices.',
    constraints: '2 <= nums.length <= 10^4\n-10^9 <= nums[i] <= 10^9\n-10^9 <= target <= 10^9',
    difficulty: 'EASY',
    time_limit_ms: 2000,
    memory_limit_mb: 256,
    tags: ['array', 'hash-table'],
    supported_languages: ['python', 'cpp', 'javascript']
  };

  // Insert Problem 2: Add Two Numbers
  const p2 = {
    id: randomUUID(),
    title: 'Add Two Numbers',
    description: 'You are given two non-empty arrays representing two non-negative integers. The digits are stored in reverse order. Add the two numbers and return the sum as an array.',
    input_format: 'Two lines, each containing a space-separated array of digits.',
    output_format: 'A single line with the resulting array of digits.',
    constraints: '1 <= array.length <= 100',
    difficulty: 'MEDIUM',
    time_limit_ms: 2000,
    memory_limit_mb: 256,
    tags: ['linked-list', 'math'],
    supported_languages: ['python', 'cpp', 'javascript']
  };

  // Insert Problem 3: Palindrome Number
  const p3 = {
    id: randomUUID(),
    title: 'Palindrome Number',
    description: 'Given an integer x, return true if x is a palindrome, and false otherwise.',
    input_format: 'A single integer x.',
    output_format: 'true or false',
    constraints: '-2^31 <= x <= 2^31 - 1',
    difficulty: 'EASY',
    time_limit_ms: 1000,
    memory_limit_mb: 256,
    tags: ['math'],
    supported_languages: ['python', 'cpp', 'javascript']
  };

  const { error: pErr } = await supabase.from('problems').upsert([p1, p2, p3]);
  if (pErr) console.error("Error inserting problems:", pErr);
  else console.log("Inserted problems!");

  // Insert Test Cases for Two Sum
  const t1 = {
    problem_id: p1.id,
    input: '[2,7,11,15]\n9',
    expected_output: '[0, 1]',
    is_sample: true
  };
  const t2 = {
    problem_id: p1.id,
    input: '[3,2,4]\n6',
    expected_output: '[1, 2]',
    is_sample: false
  };

  const { error: tErr } = await supabase.from('test_cases').upsert([t1, t2]);
  if (tErr) console.error("Error inserting test cases:", tErr);
  else console.log("Inserted test cases!");

  console.log("Seeding complete.");
}

seed().catch(console.error);
