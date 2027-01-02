export type CodingEssaySource = "doctor" | "lab" | "book";

export interface CodingEssayItem {
  id: string;
  subjectId: string;
  number: number;
  sourceTag: CodingEssaySource;
  sourceRef: string;
  sourceRefAr: string;
  title: string;
  titleAr: string;
  topic: string;
  topicAr: string;
  prompt: string;
  promptAr: string;
  expectedOutput: string;
  sampleInput?: string;
  starterCode: string;
  solutionCode: string;
  walkthroughAr: string[];
  walkthroughEn: string[];
}

export const CSE014_CODING_ESSAYS: CodingEssayItem[] = [
  // =========================================================================
  // DOCTOR'S BANK VERIFIED EXAM ESSAYS (2)
  // =========================================================================
  {
    id: "cse014-essay-01",
    subjectId: "cse014",
    number: 1,
    sourceTag: "doctor",
    sourceRef: "Doctor's Bank",
    sourceRefAr: "بنك الدكتور",
    title: "Count Inversion Pairs in an Array",
    titleAr: "عدّ الأزواج المعكوسة (Inversion Pairs) في مصفوفة",
    topic: "Nested Loops & 1D Arrays",
    topicAr: "الحلقات المتداخلة والمصفوفات الأحادية",
    prompt:
      "Given the array `int[] a = { 5, 2, 4, 1, 3 };`, write a C# program using pure arrays (no LINQ) to count all inversion pairs `(a[i], a[j])` where the first element appears BEFORE the second (`i < j`) and is strictly greater than it (`a[i] > a[j]`). Print the total count.",
    promptAr:
      "معاك المصفوفة `int[] a = { 5, 2, 4, 1, 3 };`. اكتب برنامج C# باستخدام مصفوفات صافية (بدون LINQ) يعدّ كل الـ **Inversion Pairs** `(a[i], a[j])` بحيث العنصر الأول يكون قبل التاني (`i < j`) وأكبر منه (`a[i] > a[j]`)، واطبع العدد الإجمالي.",
    expectedOutput: "7",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int[] a = { 5, 2, 4, 1, 3 };
        int count = 0;

        // TODO: Use a nested loop (j = i + 1) to count pairs where a[i] > a[j]

        Console.WriteLine(count);
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int[] a = { 5, 2, 4, 1, 3 };
        int count = 0;

        for (int i = 0; i < a.Length - 1; i++)
        {
            for (int j = i + 1; j < a.Length; j++)
            {
                if (a[i] > a[j])
                {
                    count++;
                }
            }
        }

        Console.WriteLine(count);
    }
}`,
    walkthroughAr: [
      "الفكرة: بنقارن كل عنصر `a[i]` مع كل العناصر اللي **بعده بس**، عشان كده اللوب الداخلية تبدأ من `j = i + 1` (مش من `0`!) لضمان إن دايمًا `i < j`.",
      "عند `i = 0` (`a[0] = 5`): أكبر من `2, 4, 1, 3` -> يزود `count` بمقدار `4`.",
      "عند `i = 1` (`a[1] = 2`): أكبر من `1` فقط -> يزود `count` بمقدار `1` (المجموع `5`).",
      "عند `i = 2` (`a[2] = 4`): أكبر من `1, 3` -> يزود `count` بمقدار `2` (المجموع `7`).",
      "عند `i = 3` (`a[3] = 1`): مش أكبر من `3` -> `0`. الناتج النهائي اللي بيتطبع هو `7`.",
    ],
    walkthroughEn: [
      "Use two nested loops: the outer loop picks `i` from `0` to `a.Length - 2`, and the inner loop starts at `j = i + 1` so `i < j` is guaranteed.",
      "For `i = 0` (`5`): `(5,2), (5,4), (5,1), (5,3)` -> `4` inversions.",
      "For `i = 1` (`2`): `(2,1)` -> `1` inversion (running total `5`).",
      "For `i = 2` (`4`): `(4,1), (4,3)` -> `2` inversions (running total `7`).",
      "For `i = 3` (`1`): `1 > 3` is false -> `0`. Final printed output is `7`.",
    ],
  },
  {
    id: "cse014-essay-02",
    subjectId: "cse014",
    number: 2,
    sourceTag: "doctor",
    sourceRef: "Doctor's Bank",
    sourceRefAr: "بنك الدكتور",
    title: "RemoveAll(ref int[] arr, int value) Method",
    titleAr: "دالة RemoveAll(ref int[] arr, int value) لإعادة تحجيم المصفوفة",
    topic: "Methods, ref Array Resizing & Order Preservation",
    topicAr: "الدوال وتمرير المصفوفة بـ ref والحفاظ على الترتيب",
    prompt:
      "Write a pure-array C# method `static int RemoveAll(ref int[] arr, int value)` (no LINQ) that removes all occurrences of `value` from `arr`, resizes `arr` in place via `ref` while preserving the original order of remaining elements, and returns the count of removed elements. In `Main`, read the target value from the user, call `RemoveAll`, and print the removed count and remaining elements.",
    promptAr:
      "اكتب دالة C# صافية بدون LINQ توقيعها `static int RemoveAll(ref int[] arr, int value)` تشيل كل ظهور للرقم `value` من `arr`، وتعمل **Resize** للمصفوفة الأصلية عن طريق `ref` مع الحفاظ على ترتيب العناصر الباقية، وترجع عدد العناصر اللي اتشالت. في `Main` اقرأ الرقم المطلوب، ونادي الدالة، واطبع عدد العناصر المحذوفة والعناصر المتبقية.",
    sampleInput: "2",
    expectedOutput: "Removed: 3\nRemaining: 4 7 9 5",
    starterCode: `using System;

class Program
{
    static int RemoveAll(ref int[] arr, int value)
    {
        // TODO 1: Count how many elements equal value
        // TODO 2: Create a new array of size (arr.Length - removed)
        // TODO 3: Copy elements != value in order, assign arr = result, return removed
        return 0;
    }

    static void Main()
    {
        int[] arr = { 4, 2, 7, 2, 9, 2, 5 };
        int target = int.Parse(Console.ReadLine());

        int removed = RemoveAll(ref arr, target);
        Console.WriteLine("Removed: " + removed);
        Console.Write("Remaining:");
        for (int i = 0; i < arr.Length; i++)
            Console.Write(" " + arr[i]);
        Console.WriteLine();
    }
}`,
    solutionCode: `using System;

class Program
{
    static int RemoveAll(ref int[] arr, int value)
    {
        int removed = 0;
        for (int i = 0; i < arr.Length; i++)
        {
            if (arr[i] == value)
                removed++;
        }

        int[] result = new int[arr.Length - removed];
        int k = 0;
        for (int i = 0; i < arr.Length; i++)
        {
            if (arr[i] != value)
            {
                result[k] = arr[i];
                k++;
            }
        }

        arr = result;
        return removed;
    }

    static void Main()
    {
        int[] arr = { 4, 2, 7, 2, 9, 2, 5 };
        int target = int.Parse(Console.ReadLine());

        int removed = RemoveAll(ref arr, target);
        Console.WriteLine("Removed: " + removed);
        Console.Write("Remaining:");
        for (int i = 0; i < arr.Length; i++)
            Console.Write(" " + arr[i]);
        Console.WriteLine();
    }
}`,
    walkthroughAr: [
      "الـ **Array** في C# حجمها ثابت، فعشان نصغّر `arr` في `Main` لازم نمررها بـ `ref` عشان لما نكتب `arr = result;` المرجع الأصلي في `Main` يتغير للمصفوفة الجديدة.",
      "أول لفة (**Pass 1**): بنعد كام عنصر بيساوي `value` ونحطه في `removed`.",
      "بنحجز مصفوفة جديدة بالحجم المظبوط بالظبط: `int[] result = new int[arr.Length - removed];`.",
      "تاني لفة (**Pass 2**): بنعدي على `arr` بالترتيب، وأي عنصر لا يساوي `value` بننسخه في `result[k++]` فبيفضل نفس الترتيب الأصلي.",
      "في الآخر نعمل `arr = result;` ونرجّع `removed`. لو المدخل `2` على `{4,2,7,2,9,2,5}` هيطبع `Removed: 3` و `Remaining: 4 7 9 5`.",
    ],
    walkthroughEn: [
      "Arrays in C# have a fixed length. Passing `ref int[] arr` lets `arr = result;` rebind the caller's variable in `Main` to the resized array.",
      "Pass 1: loop over `arr` and count how many elements match `value` (`removed`).",
      "Allocate `int[] result = new int[arr.Length - removed];` with the exact remaining size.",
      "Pass 2: copy every element where `arr[i] != value` into `result[k++]`, preserving the original left-to-right order.",
      "Assign `arr = result;` and `return removed;`. With input `2` on `{4, 2, 7, 2, 9, 2, 5}`, it prints `Removed: 3` and `Remaining: 4 7 9 5`.",
    ],
  },

  // =========================================================================
  // LAB 5 OFFICIAL EXERCISES (3)
  // =========================================================================
  {
    id: "cse014-lab5-ex1",
    subjectId: "cse014",
    number: 3,
    sourceTag: "lab",
    sourceRef: "Lab 5 · Ex 1",
    sourceRefAr: "معمل 5 · تمرين 1",
    title: "Class Attendance Percentage & Exam Eligibility",
    titleAr: "حساب نسبة الحضور وأهلية دخول الامتحان",
    topic: "User Input, Floating-Point Division & Branching",
    topicAr: "إدخال المستخدم وقسمة الكسور والشروط",
    prompt:
      "Write a C# program to accept the total number of working days and the total number of absent days from the user, calculate the percentage of classes attended, and print whether the student can sit in the exam (cannot sit if attendance is less than `75%`).",
    promptAr:
      "اكتب برنامج C# يقرأ من المستخدم إجمالي أيام الدراسة (`workingDays`) وإجمالي أيام الغياب (`absentDays`)، ويحسب نسبة الحضور المئوية، ولو النسبة أقل من `75%` يطبع إن الطالب غير مسموح له بدخول الامتحان.",
    sampleInput: "40\n12",
    expectedOutput: "Attendance: 70%\nNot allowed to sit in exam",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int workingDays = Convert.ToInt32(Console.ReadLine());
        int absentDays = Convert.ToInt32(Console.ReadLine());

        // TODO: Calculate attended days, double percentage, and check < 75
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int workingDays = Convert.ToInt32(Console.ReadLine());
        int absentDays = Convert.ToInt32(Console.ReadLine());

        int attended = workingDays - absentDays;
        double percentage = ((double)attended / workingDays) * 100;

        Console.WriteLine("Attendance: " + percentage + "%");
        if (percentage < 75)
            Console.WriteLine("Not allowed to sit in exam");
        else
            Console.WriteLine("Allowed to sit in exam");
    }
}`,
    walkthroughAr: [
      "أيام الحضور الفعلية = `workingDays - absentDays` (`40 - 12 = 28`).",
      "فخ مهم جدًا: لازم تعمل `(double)attended / workingDays` قبل الضرب في `100`، لأن `28 / 40` بقسمة `int` هتديك `0`!",
      "النسبة تطلع `70%` وهي أقل من `75` فبيطبع `Not allowed to sit in exam`.",
    ],
    walkthroughEn: [
      "Compute attended classes as `workingDays - absentDays` (`40 - 12 = 28`).",
      "Cast `attended` to `double` before dividing (`(double)attended / workingDays * 100`) to avoid integer division truncating to `0`.",
      "Compare `percentage < 75` to print exam eligibility.",
    ],
  },
  {
    id: "cse014-lab5-ex2",
    subjectId: "cse014",
    number: 4,
    sourceTag: "lab",
    sourceRef: "Lab 5 · Ex 2",
    sourceRefAr: "معمل 5 · تمرين 2",
    title: "Maximum & Minimum of Three Numbers",
    titleAr: "أكبر وأصغر رقم من 3 أرقام (أو تساويها)",
    topic: "Conditionals & Logical Comparisons",
    topicAr: "الشروط والمقارنات المنطقية",
    prompt:
      "Write a C# program to accept three numbers from the user and print the maximum and minimum. If all three numbers are equal, print `All numbers are equal`.",
    promptAr:
      "اكتب برنامج C# يقرأ 3 أرقام من المستخدم ويطبع الأكبر (`Max`) والأصغر (`Min`)، ولو التلات أرقام متساويين يطبع `All numbers are equal`.",
    sampleInput: "12\n5\n19",
    expectedOutput: "Max: 19\nMin: 5",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int a = Convert.ToInt32(Console.ReadLine());
        int b = Convert.ToInt32(Console.ReadLine());
        int c = Convert.ToInt32(Console.ReadLine());

        // TODO: Check equality first, otherwise find max and min
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int a = Convert.ToInt32(Console.ReadLine());
        int b = Convert.ToInt32(Console.ReadLine());
        int c = Convert.ToInt32(Console.ReadLine());

        if (a == b && b == c)
        {
            Console.WriteLine("All numbers are equal");
        }
        else
        {
            int max = a;
            if (b > max) max = b;
            if (c > max) max = c;

            int min = a;
            if (b < min) min = b;
            if (c < min) min = c;

            Console.WriteLine("Max: " + max);
            Console.WriteLine("Min: " + min);
        }
    }
}`,
    walkthroughAr: [
      "الأول نختبر حالة التساوي `if (a == b && b == c)` (خد بالك ما ينفعش تكتب `a == b == c` في C#!).",
      "لو مش متساويين، نفترض `max = a` و `min = a` وبعدين نقارن كل واحد مع `b` و `c` بخطوات بسيطة من غير شروط متداخلة معقدة.",
      "للمدخل `12, 5, 19`: `max` يبقى `19` و `min` يبقى `5`.",
    ],
    walkthroughEn: [
      "First check `a == b && b == c` (chained `a == b == c` does not compile in C#).",
      "Initialize `max = a` and `min = a`, then update each against `b` and `c`.",
      "For `12, 5, 19`, prints `Max: 19` and `Min: 5`.",
    ],
  },
  {
    id: "cse014-lab5-ex3",
    subjectId: "cse014",
    number: 5,
    sourceTag: "lab",
    sourceRef: "Lab 5 · Ex 3",
    sourceRefAr: "معمل 5 · تمرين 3",
    title: "Divisible by Both 2 and 3",
    titleAr: "اختبار قابلية القسمة على 2 و 3 معًا",
    topic: "Modulus Operator (%) & Logical AND (&&)",
    topicAr: "باقي القسمة (%) ورابط الشرط المنطقي (&&)",
    prompt:
      "Write a C# program to accept an integer from the user and determine whether it is divisible by both `2` and `3`.",
    promptAr:
      "اكتب برنامج C# يقرأ رقم صحيح من المستخدم ويتأكد هل بيقبل القسمة على `2` و `3` معًا ولا لأ.",
    sampleInput: "18",
    expectedOutput: "18 is divisible by both 2 and 3",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int n = Convert.ToInt32(Console.ReadLine());

        // TODO: Check n % 2 == 0 && n % 3 == 0
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int n = Convert.ToInt32(Console.ReadLine());

        if (n % 2 == 0 && n % 3 == 0)
            Console.WriteLine(n + " is divisible by both 2 and 3");
        else
            Console.WriteLine(n + " is NOT divisible by both 2 and 3");
    }
}`,
    walkthroughAr: [
      "الرقم يقبل القسمة على `2` لو `n % 2 == 0`، وعلى `3` لو `n % 3 == 0`.",
      "لازم نربط الشرطين بـ `&&` (وليس `||`) عشان المطلوب الاتنين معًا.",
      "للمدخل `18`: `18 % 2 == 0` (`true`) و `18 % 3 == 0` (`true`) -> يطبع النتيجة الإيجابية.",
    ],
    walkthroughEn: [
      "Divisibility means zero remainder: `n % 2 == 0` and `n % 3 == 0`.",
      "Combine with `&&` so both conditions must hold simultaneously.",
      "For `18`, both remainders are `0`.",
    ],
  },

  // =========================================================================
  // LAB 6 OFFICIAL EXERCISES (4)
  // =========================================================================
  {
    id: "cse014-lab6-ex4",
    subjectId: "cse014",
    number: 6,
    sourceTag: "lab",
    sourceRef: "Lab 6 · Ex 4",
    sourceRefAr: "معمل 6 · تمرين 4",
    title: "Right-Triangle Star Pattern",
    titleAr: "طباعة مثلث النجوم القائم (4 صفوف)",
    topic: "Nested for Loops",
    topicAr: "حلقات for المتداخلة",
    prompt:
      "Write a C# program using nested `for` loops to print a 4-row right-triangle star pattern (`*`, `* *`, `* * *`, `* * * *`).",
    promptAr:
      "اكتب برنامج C# باستخدام حلقات `for` متداخلة يطبع مثلث نجوم من 4 صفوف (`*` ثم `* *` ثم `* * *` ثم `* * * *`).",
    expectedOutput: "*\n* *\n* * *\n* * * *",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        // TODO: Outer loop i = 1..4, inner loop j = 1..i printing "*"
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        for (int i = 1; i <= 4; i++)
        {
            for (int j = 1; j <= i; j++)
            {
                if (j > 1) Console.Write(" ");
                Console.Write("*");
            }
            Console.WriteLine();
        }
    }
}`,
    walkthroughAr: [
      "اللوب الخارجية `i` بتمشي على الصفوف من `1` لـ `4`.",
      "اللوب الداخلية `j` بتمشي من `1` لـ `i` فتطبع نجمة واحدة في الصف 1 ونجمتين في الصف 2 وهكذا باستخدام `Console.Write`.",
      "بعد ما تخلص اللوب الداخلية نعمل `Console.WriteLine()` عشان ننزل سطر جديد.",
    ],
    walkthroughEn: [
      "Outer loop `i` controls the row number (`1` to `4`).",
      "Inner loop `j` runs `1` to `i`, printing `*` on the same line with `Console.Write`.",
      "Call `Console.WriteLine()` after each inner loop finishes.",
    ],
  },
  {
    id: "cse014-lab6-ex5",
    subjectId: "cse014",
    number: 7,
    sourceTag: "lab",
    sourceRef: "Lab 6 · Ex 5",
    sourceRefAr: "معمل 6 · تمرين 5",
    title: "4×4 Repeating Row Pattern (1 2 3 4)",
    titleAr: "طباعة شبكة 4×4 متكررة (1 2 3 4)",
    topic: "Nested for Loops",
    topicAr: "حلقات for المتداخلة",
    prompt:
      "Write a C# program using nested `for` loops to print `1 2 3 4` on each of 4 rows.",
    promptAr:
      "اكتب برنامج C# باستخدام حلقات `for` متداخلة يطبع `1 2 3 4` متكررة في 4 صفوف.",
    expectedOutput: "1 2 3 4\n1 2 3 4\n1 2 3 4\n1 2 3 4",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        // TODO: 4 rows, each printing j from 1 to 4
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        for (int i = 1; i <= 4; i++)
        {
            for (int j = 1; j <= 4; j++)
            {
                if (j > 1) Console.Write(" ");
                Console.Write(j);
            }
            Console.WriteLine();
        }
    }
}`,
    walkthroughAr: [
      "عكس المثلث، هنا اللوب الداخلية `j` ثابتة دايمًا من `1` لـ `4` في كل صف.",
      "في كل صف بنطبع `j` (`1 2 3 4`) ثم ننزل سطر بـ `Console.WriteLine()`.",
    ],
    walkthroughEn: [
      "Both outer `i` and inner `j` run from `1` to `4`.",
      "Each row prints `j` (`1 2 3 4`) followed by a newline.",
    ],
  },
  {
    id: "cse014-lab6-ex6",
    subjectId: "cse014",
    number: 8,
    sourceTag: "lab",
    sourceRef: "Lab 6 · Ex 6",
    sourceRefAr: "معمل 6 · تمرين 6",
    title: "4×4 Sequential Counter Grid (1 to 16)",
    titleAr: "طباعة شبكة 4×4 بأرقام متسلسلة من 1 لـ 16",
    topic: "Nested Loops with Running Counter",
    topicAr: "الحلقات المتداخلة مع عدّاد تراكمي",
    prompt:
      "Write a C# program using nested `for` loops to print the numbers `1` through `16` arranged in 4 rows of 4 numbers each.",
    promptAr:
      "اكتب برنامج C# باستخدام حلقات `for` متداخلة يطبع الأرقام المتسلسلة من `1` لـ `16` في 4 صفوف × 4 أعمدة.",
    expectedOutput: "1 2 3 4\n5 6 7 8\n9 10 11 12\n13 14 15 16",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int count = 1;
        // TODO: 4x4 nested loop printing count++
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int count = 1;
        for (int i = 1; i <= 4; i++)
        {
            for (int j = 1; j <= 4; j++)
            {
                if (j > 1) Console.Write(" ");
                Console.Write(count);
                count++;
            }
            Console.WriteLine();
        }
    }
}`,
    walkthroughAr: [
      "السر هنا هو تعريف عدّاد `int count = 1;` **قبل** اللوب الخارجية عشان ما يرجعش لـ `1` في كل صف جديد.",
      "جوه اللوب الداخلية بنطبع `count` ونزوده بـ `count++` فيطلع `1..4` ثم `5..8` ثم `9..12` ثم `13..16`.",
    ],
    walkthroughEn: [
      "Declare `int count = 1;` outside both loops so it persists across rows.",
      "Print `count` and increment `count++` inside the inner loop.",
    ],
  },
  {
    id: "cse014-lab6-ex7",
    subjectId: "cse014",
    number: 9,
    sourceTag: "lab",
    sourceRef: "Lab 6 · Ex 7",
    sourceRefAr: "معمل 6 · تمرين 7",
    title: "Positive / Negative / Zero with Nested Even-Odd Check",
    titleAr: "تصنيف الرقم (موجب/سالب/صفر) وفحص الزوجي والفردي للموجب",
    topic: "Nested if / else Statements",
    topicAr: "الشروط المتداخلة (Nested if)",
    prompt:
      "Write a C# program to check if a given number is positive, negative, or `0`. If it is positive, also check whether it is even or odd and display the appropriate message.",
    promptAr:
      "اكتب برنامج C# يفحص هل الرقم موجب ولا سالب ولا صفر. ولو كان موجب، يفحص كمان هل هو زوجي (`Even`) ولا فردي (`Odd`) ويطبع رسالة مناسبة.",
    sampleInput: "14",
    expectedOutput: "Positive and Even",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int n = Convert.ToInt32(Console.ReadLine());

        // TODO: Check > 0 (nested even/odd), < 0, or == 0
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int n = Convert.ToInt32(Console.ReadLine());

        if (n > 0)
        {
            if (n % 2 == 0)
                Console.WriteLine("Positive and Even");
            else
                Console.WriteLine("Positive and Odd");
        }
        else if (n < 0)
        {
            Console.WriteLine("Negative");
        }
        else
        {
            Console.WriteLine("Zero");
        }
    }
}`,
    walkthroughAr: [
      "الأول نقسّم الحالات التلاتة: `n > 0` أو `n < 0` أو `else` (صفر).",
      "جوه فرع `n > 0` فقط نعمل شرط داخلي `if (n % 2 == 0)` للتفريق بين `Positive and Even` و `Positive and Odd`.",
    ],
    walkthroughEn: [
      "Branch into `n > 0`, `n < 0`, and `else` (`0`).",
      "Inside the `n > 0` branch, nest `if (n % 2 == 0)` to distinguish even vs. odd.",
    ],
  },

  // =========================================================================
  // LAB 7 OFFICIAL EXERCISES (3)
  // =========================================================================
  {
    id: "cse014-lab7-ex1",
    subjectId: "cse014",
    number: 10,
    sourceTag: "lab",
    sourceRef: "Lab 7 · Ex 1",
    sourceRefAr: "معمل 7 · تمرين 1",
    title: "Store & Print 1D Array Elements",
    titleAr: "تخزين وطباعة عناصر مصفوفة أحادية",
    topic: "1D Arrays & Traversal Loops",
    topicAr: "المصفوفات الأحادية والمرور عليها",
    prompt:
      "Write a C# program that stores numerical elements `{ 10, 20, 30, 40, 50 }` in a 1D array and prints all elements.",
    promptAr:
      "اكتب برنامج C# يخزن الأرقام `{ 10, 20, 30, 40, 50 }` في مصفوفة أحادية ويطبع كل عناصرها.",
    expectedOutput: "10 20 30 40 50",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int[] nums = { 10, 20, 30, 40, 50 };
        // TODO: Loop through nums and print elements
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int[] nums = { 10, 20, 30, 40, 50 };
        for (int i = 0; i < nums.Length; i++)
        {
            if (i > 0) Console.Write(" ");
            Console.Write(nums[i]);
        }
        Console.WriteLine();
    }
}`,
    walkthroughAr: [
      "الفهرسة في C# تبدأ من `0` لحد `nums.Length - 1` (يعني الشرط دايمًا `i < nums.Length` وليس `<=`).",
      "في كل لفة بنطبع `nums[i]` بالترتيب.",
    ],
    walkthroughEn: [
      "Iterate `i` from `0` to `nums.Length - 1` (`i < nums.Length`).",
      "Print each `nums[i]` separated by spaces.",
    ],
  },
  {
    id: "cse014-lab7-ex2",
    subjectId: "cse014",
    number: 11,
    sourceTag: "lab",
    sourceRef: "Lab 7 · Ex 2",
    sourceRefAr: "معمل 7 · تمرين 2",
    title: "Print Array Elements Divisible by 2",
    titleAr: "طباعة عناصر المصفوفة القابلة للقسمة على 2",
    topic: "1D Arrays & Conditional Filtering",
    topicAr: "المصفوفات الأحادية وتصفية العناصر",
    prompt:
      "Write a C# program that stores `{ 3, 6, 1, 8, 9, 3 }` in an array and prints only the elements that are divisible by `2`.",
    promptAr:
      "اكتب برنامج C# يخزن المصفوفة `{ 3, 6, 1, 8, 9, 3 }` ويطبع العناصر القابلة للقسمة على `2` فقط.",
    expectedOutput: "6 8",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int[] nums = { 3, 6, 1, 8, 9, 3 };
        // TODO: Print elements where element % 2 == 0
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int[] nums = { 3, 6, 1, 8, 9, 3 };
        bool first = true;
        foreach (int x in nums)
        {
            if (x % 2 == 0)
            {
                if (!first) Console.Write(" ");
                Console.Write(x);
                first = false;
            }
        }
        Console.WriteLine();
    }
}`,
    walkthroughAr: [
      "نستخدم `foreach (int x in nums)` ونفحص `if (x % 2 == 0)`.",
      "العناصر اللي بتحقق الشرط من `{ 3, 6, 1, 8, 9, 3 }` هي `6` و `8` فقط.",
    ],
    walkthroughEn: [
      "Traverse `nums` with `foreach` and test `x % 2 == 0`.",
      "Only `6` and `8` satisfy the condition.",
    ],
  },
  {
    id: "cse014-lab7-ex3",
    subjectId: "cse014",
    number: 12,
    sourceTag: "lab",
    sourceRef: "Lab 7 · Ex 3",
    sourceRefAr: "معمل 7 · تمرين 3",
    title: "Sum of 1D Array Elements",
    titleAr: "حساب مجموع عناصر مصفوفة أحادية",
    topic: "1D Arrays & Accumulation",
    topicAr: "المصفوفات الأحادية والتجميع",
    prompt:
      "Write a C# program that stores `{ 1, 6, 3, 8 }` in an array and prints the sum of its elements.",
    promptAr:
      "اكتب برنامج C# يخزن المصفوفة `{ 1, 6, 3, 8 }` ويطبع مجموع عناصرها.",
    expectedOutput: "18",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int[] nums = { 1, 6, 3, 8 };
        int sum = 0;
        // TODO: Accumulate sum of nums and print it
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int[] nums = { 1, 6, 3, 8 };
        int sum = 0;
        foreach (int x in nums)
        {
            sum += x;
        }
        Console.WriteLine(sum);
    }
}`,
    walkthroughAr: [
      "نبدأ `int sum = 0;` قبل اللوب، وفي كل لفة نجمع `sum += x`.",
      "`1 + 6 + 3 + 8 = 18`.",
    ],
    walkthroughEn: [
      "Initialize `sum = 0`, add each element via `sum += x`, and print `18`.",
    ],
  },

  // =========================================================================
  // LAB 8 OFFICIAL EXERCISE (1)
  // =========================================================================
  {
    id: "cse014-lab8-ex3",
    subjectId: "cse014",
    number: 13,
    sourceTag: "lab",
    sourceRef: "Lab 8 · Ex 3",
    sourceRefAr: "معمل 8 · تمرين 3",
    title: "Read Array Elements from User & Print Them",
    titleAr: "قراءة عناصر مصفوفة من المستخدم وطباعتها",
    topic: "Dynamic-Size 1D Arrays & User Input",
    topicAr: "تعبئة المصفوفات من المستخدم",
    prompt:
      "Write a C# program that reads an array size `n` and `n` integer elements entered by the user, stores them in an array, and prints them.",
    promptAr:
      "اكتب برنامج C# يقرأ حجم المصفوفة `n` ثم يقرأ `n` عنصر من المستخدم ويخزنهم في مصفوفة ويطبعهم.",
    sampleInput: "4\n5\n10\n15\n20",
    expectedOutput: "5 10 15 20",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int n = Convert.ToInt32(Console.ReadLine());
        int[] arr = new int[n];

        // TODO: Fill arr[i] with Console.ReadLine(), then print arr
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int n = Convert.ToInt32(Console.ReadLine());
        int[] arr = new int[n];

        for (int i = 0; i < arr.Length; i++)
        {
            arr[i] = Convert.ToInt32(Console.ReadLine());
        }

        for (int i = 0; i < arr.Length; i++)
        {
            if (i > 0) Console.Write(" ");
            Console.Write(arr[i]);
        }
        Console.WriteLine();
    }
}`,
    walkthroughAr: [
      "بنقرأ `n` الأول ونحجز المصفوفة بـ `new int[n]`.",
      "أول `for` بتعبّي `arr[i]` من المستخدم (ما ينفعش `foreach` للتعديل/الإدخال لأن متغير `foreach` للقراءة فقط!).",
      "تاني `for` بتطبع العناصر المخزنة بالترتيب.",
    ],
    walkthroughEn: [
      "Read `n` and allocate `new int[n]`.",
      "Use an indexed `for` loop to assign `arr[i]` (remember `foreach` iteration variables are read-only).",
      "Print all stored elements in order.",
    ],
  },

  // =========================================================================
  // LAB 9 OFFICIAL REVISION EXERCISES (12)
  // =========================================================================
  {
    id: "cse014-lab9-ex1",
    subjectId: "cse014",
    number: 14,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 1",
    sourceRefAr: "معمل 9 · تمرين 1",
    title: "Multiplication Table Up to 10",
    titleAr: "طباعة جدول ضرب رقم حتى 10",
    topic: "for Loops",
    topicAr: "حلقة for",
    prompt:
      "Write a C# program to read an integer `n` and print its multiplication table from `1` up to `10`.",
    promptAr:
      "اكتب برنامج C# يقرأ رقم `n` ويطبع جدول الضرب بتاعه من `1` لحد `10`.",
    sampleInput: "5",
    expectedOutput:
      "5 x 1 = 5\n5 x 2 = 10\n5 x 3 = 15\n5 x 4 = 20\n5 x 5 = 25\n5 x 6 = 30\n5 x 7 = 35\n5 x 8 = 40\n5 x 9 = 45\n5 x 10 = 50",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int n = Convert.ToInt32(Console.ReadLine());
        // TODO: Loop i = 1..10 printing n x i = (n * i)
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int n = Convert.ToInt32(Console.ReadLine());
        for (int i = 1; i <= 10; i++)
        {
            Console.WriteLine(n + " x " + i + " = " + (n * i));
        }
    }
}`,
    walkthroughAr: [
      "حلقة `for` بسيطة تبدأ من `i = 1` وتقف عند `i <= 10`.",
      "نحط `(n * i)` بين أقواس عشان الضرب يتنفذ قبل ربط النصوص بـ `+`.",
    ],
    walkthroughEn: [
      "Loop `i` from `1` through `10` and print `n + \" x \" + i + \" = \" + (n * i)`.",
    ],
  },
  {
    id: "cse014-lab9-ex2",
    subjectId: "cse014",
    number: 15,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 2",
    sourceRefAr: "معمل 9 · تمرين 2",
    title: "Sentinel Loop: Stop on Zero or Negative Number",
    titleAr: "حلقة التوقف عند الصفر أو السالب (do-while)",
    topic: "do-while Sentinel Loops",
    topicAr: "حلقات do-while وشرط التوقف",
    prompt:
      "Write a C# program that keeps asking the user to enter a number and stops as soon as the user enters `0` or a negative number.",
    promptAr:
      "اكتب برنامج C# يفضل يطلب من المستخدم يدخل رقم ويتوقف فورًا أول ما يدخل `0` أو رقم سالب.",
    sampleInput: "7\n3\n0",
    expectedOutput: "Entered: 7\nEntered: 3\nStopped.",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int n;
        // TODO: Use a do-while loop that stops when n <= 0
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int n;
        do
        {
            n = Convert.ToInt32(Console.ReadLine());
            if (n > 0)
                Console.WriteLine("Entered: " + n);
        } while (n > 0);

        Console.WriteLine("Stopped.");
    }
}`,
    walkthroughAr: [
      "نستخدم `do-while` عشان لازم نقرأ من المستخدم **مرة واحدة على الأقل** قبل ما نفحص الشرط.",
      "طول ما `n > 0` اللوب مكملة؛ وأول ما يدخل `0` أو رقم سالب الشرط يبقى `false` وتخرج وتطبع `Stopped.`.",
    ],
    walkthroughEn: [
      "Use `do-while` so at least one number is read before checking `while (n > 0)`.",
      "As soon as `n <= 0`, the loop terminates cleanly.",
    ],
  },
  {
    id: "cse014-lab9-ex3",
    subjectId: "cse014",
    number: 16,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 3",
    sourceRefAr: "معمل 9 · تمرين 3",
    title: "Increasing Column Triangle (1 / 1 2 / 1 2 3 / 1 2 3 4)",
    titleAr: "مثلث الأرقام المتزايدة (1 / 1 2 / 1 2 3 / 1 2 3 4)",
    topic: "Nested for Loops",
    topicAr: "حلقات for المتداخلة",
    prompt:
      "Write a C# program using nested loops to print the 4-row pattern `1`, `1 2`, `1 2 3`, `1 2 3 4`.",
    promptAr:
      "اكتب برنامج C# باستخدام حلقات متداخلة يطبع المثلث `1` ثم `1 2` ثم `1 2 3` ثم `1 2 3 4`.",
    expectedOutput: "1\n1 2\n1 2 3\n1 2 3 4",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        // TODO: Outer i = 1..4, inner j = 1..i printing j
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        for (int i = 1; i <= 4; i++)
        {
            for (int j = 1; j <= i; j++)
            {
                if (j > 1) Console.Write(" ");
                Console.Write(j);
            }
            Console.WriteLine();
        }
    }
}`,
    walkthroughAr: [
      "الفرق الجوهري في أنماط المثلثات: هنا كل صف بيبدأ من `1` ويزيد، فبنطبع **عدّاد الأعمدة `j`** مش `i`.",
    ],
    walkthroughEn: [
      "Print the inner column variable `j` (`1` to `i`) on each row `i`.",
    ],
  },
  {
    id: "cse014-lab9-ex4",
    subjectId: "cse014",
    number: 17,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 4",
    sourceRefAr: "معمل 9 · تمرين 4",
    title: "Repeated Row-Number Triangle (1 / 2 2 / 3 3 3 / 4 4 4 4)",
    titleAr: "مثلث تكرار رقم الصف (1 / 2 2 / 3 3 3 / 4 4 4 4)",
    topic: "Nested for Loops",
    topicAr: "حلقات for المتداخلة",
    prompt:
      "Write a C# program using nested loops to print `1`, `2 2`, `3 3 3`, `4 4 4 4`.",
    promptAr:
      "اكتب برنامج C# باستخدام حلقات متداخلة يطبع `1` ثم `2 2` ثم `3 3 3` ثم `4 4 4 4`.",
    expectedOutput: "1\n2 2\n3 3 3\n4 4 4 4",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        // TODO: Outer i = 1..4, inner j = 1..i printing i
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        for (int i = 1; i <= 4; i++)
        {
            for (int j = 1; j <= i; j++)
            {
                if (j > 1) Console.Write(" ");
                Console.Write(i);
            }
            Console.WriteLine();
        }
    }
}`,
    walkthroughAr: [
      "نفس هيكل تمرين 3 بالظبط، لكن بنطبع **رقم الصف `i`** بدل `j` عشان نفس الرقم يتكرر على طول الصف.",
    ],
    walkthroughEn: [
      "Same nested bounds as Exercise 3, but print outer row index `i` instead of `j`.",
    ],
  },
  {
    id: "cse014-lab9-ex5",
    subjectId: "cse014",
    number: 18,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 5",
    sourceRefAr: "معمل 9 · تمرين 5",
    title: "Floyd's Sequential Triangle (1 / 2 3 / 4 5 6 / 7 8 9 10)",
    titleAr: "مثلث الأرقام المتتالية (1 / 2 3 / 4 5 6 / 7 8 9 10)",
    topic: "Nested Loops & Persistent Counter",
    topicAr: "الحلقات المتداخلة مع عدّاد مستمر",
    prompt:
      "Write a C# program using nested loops to print `1`, `2 3`, `4 5 6`, `7 8 9 10`.",
    promptAr:
      "اكتب برنامج C# باستخدام حلقات متداخلة يطبع المثلث المتسلسل `1` ثم `2 3` ثم `4 5 6` ثم `7 8 9 10`.",
    expectedOutput: "1\n2 3\n4 5 6\n7 8 9 10",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int num = 1;
        // TODO: Outer i = 1..4, inner j = 1..i printing num++
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int num = 1;
        for (int i = 1; i <= 4; i++)
        {
            for (int j = 1; j <= i; j++)
            {
                if (j > 1) Console.Write(" ");
                Console.Write(num);
                num++;
            }
            Console.WriteLine();
        }
    }
}`,
    walkthroughAr: [
      "بنعرف `int num = 1;` برا الحلقات، وجوه اللوب الداخلية بنطبع `num` ونعمل `num++` فيكمّل العد من `1` لحد `10`.",
    ],
    walkthroughEn: [
      "Keep `int num = 1;` outside the loops and print `num++` inside `j = 1..i`.",
    ],
  },
  {
    id: "cse014-lab9-ex6",
    subjectId: "cse014",
    number: 19,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 6",
    sourceRefAr: "معمل 9 · تمرين 6",
    title: "Centered Diamond Star Pattern (9 Rows)",
    titleAr: "طباعة شكل المعين (Diamond) بالنجوم",
    topic: "Symmetric Nested Loops (Spaces + Stars)",
    topicAr: "الحلقات المتداخلة المتماثلة (مسافات + نجوم)",
    prompt:
      "Write a C# program to print a centered 9-row diamond star pattern expanding from `1` to `9` stars (`2*i - 1`) and shrinking back to `1`.",
    promptAr:
      "اكتب برنامج C# يطبع شكل المعين (**Diamond**) من 9 صفوف بالنجوم: يطلع من نجمة واحدة لحد 9 نجوم في النص (`2*i - 1`) وبعدين ينزل تاني لنجمة واحدة.",
    expectedOutput:
      "    *\n   ***\n  *****\n *******\n*********\n *******\n  *****\n   ***\n    *",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int n = 5;
        // TODO: Upper half i = 1..n, then lower half i = n-1..1
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int n = 5;

        for (int i = 1; i <= n; i++)
        {
            for (int s = 1; s <= n - i; s++) Console.Write(" ");
            for (int k = 1; k <= 2 * i - 1; k++) Console.Write("*");
            Console.WriteLine();
        }

        for (int i = n - 1; i >= 1; i--)
        {
            for (int s = 1; s <= n - i; s++) Console.Write(" ");
            for (int k = 1; k <= 2 * i - 1; k++) Console.Write("*");
            Console.WriteLine();
        }
    }
}`,
    walkthroughAr: [
      "نقسم المعين نصين: نص فوق (`i = 1..5`) ونص تحت (`i = 4..1`).",
      "في كل صف `i`: عدد المسافات قبل النجوم = `n - i`، وعدد النجوم = `2 * i - 1` (يعني `1, 3, 5, 7, 9` ثم `7, 5, 3, 1`).",
    ],
    walkthroughEn: [
      "Split into upper half (`i = 1..5`) and lower half (`i = 4..1`).",
      "Each row prints `n - i` leading spaces followed by `2 * i - 1` stars.",
    ],
  },
  {
    id: "cse014-lab9-ex7",
    subjectId: "cse014",
    number: 20,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 7",
    sourceRefAr: "معمل 9 · تمرين 7",
    title: "Triangle Classifier (Equilateral / Isosceles / Scalene)",
    titleAr: "تصنيف نوع المثلث حسب أضلاعه",
    topic: "if / else if & Logical Operators",
    topicAr: "الشروط المتعددة والعوامل المنطقية",
    prompt:
      "Write a C# program to read three side lengths of a triangle and classify it as `Equilateral` (all 3 equal), `Isosceles` (exactly 2 equal), or `Scalene` (all 3 different).",
    promptAr:
      "اكتب برنامج C# يقرأ أطوال 3 أضلاع لمثلث ويحدد نوعه: متساوي الأضلاع (`Equilateral`) أو متساوي الساقين (`Isosceles`) أو مختلف الأضلاع (`Scalene`).",
    sampleInput: "5\n5\n8",
    expectedOutput: "Isosceles",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int a = Convert.ToInt32(Console.ReadLine());
        int b = Convert.ToInt32(Console.ReadLine());
        int c = Convert.ToInt32(Console.ReadLine());

        // TODO: Classify Equilateral, Isosceles, or Scalene
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int a = Convert.ToInt32(Console.ReadLine());
        int b = Convert.ToInt32(Console.ReadLine());
        int c = Convert.ToInt32(Console.ReadLine());

        if (a == b && b == c)
            Console.WriteLine("Equilateral");
        else if (a == b || b == c || a == c)
            Console.WriteLine("Isosceles");
        else
            Console.WriteLine("Scalene");
    }
}`,
    walkthroughAr: [
      "لازم تختبر `Equilateral` (`a == b && b == c`) **الأول** قبل `Isosceles` (`a == b || b == c || a == c`) عشان المثلث متساوي الأضلاع بيحقق شرط الـ `||` كمان!",
      "لو ولا ضلعين قد بعض، يدخل في `else` ويطبع `Scalene`.",
    ],
    walkthroughEn: [
      "Test `a == b && b == c` FIRST (`Equilateral`), then `a == b || b == c || a == c` (`Isosceles`), else `Scalene`.",
    ],
  },
  {
    id: "cse014-lab9-ex8",
    subjectId: "cse014",
    number: 21,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 8",
    sourceRefAr: "معمل 9 · تمرين 8",
    title: "Check Alphabet Letter: Vowel or Consonant",
    titleAr: "فحص الحرف: متحرك (Vowel) أم ساكن (Consonant)",
    topic: "char Type & switch / Logical OR",
    topicAr: "النوع char وجملة switch",
    prompt:
      "Write a C# program to read an alphabet letter from the user and determine whether it is a `Vowel` (`a, e, i, o, u`, case-insensitive) or a `Consonant`.",
    promptAr:
      "اكتب برنامج C# يقرأ حرف إنجليزي من المستخدم ويحدد هل هو حرف متحرك (`Vowel`: `a, e, i, o, u` كابيتال أو سمول) ولا ساكن (`Consonant`).",
    sampleInput: "e",
    expectedOutput: "Vowel",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        char ch = char.ToLower(Console.ReadLine()[0]);
        // TODO: Use switch or if to print Vowel or Consonant
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        char ch = char.ToLower(Console.ReadLine()[0]);
        switch (ch)
        {
            case 'a':
            case 'e':
            case 'i':
            case 'o':
            case 'u':
                Console.WriteLine("Vowel");
                break;
            default:
                Console.WriteLine("Consonant");
                break;
        }
    }
}`,
    walkthroughAr: [
      "حولنا الحرف لحرف صغير بـ `char.ToLower(...)` عشان نغطي `A, E, I, O, U` و `a, e, i, o, u` في نفس الوقت.",
      "في `switch` في C#، ينفع تكدّس حالات فاضية ورا بعض (`case 'a': case 'e': ...`) لكن أي `case` فيها كود لازم تنتهي بـ `break;`.",
    ],
    walkthroughEn: [
      "Normalize to lowercase with `char.ToLower`, then group empty vowel `case` labels before `Console.WriteLine(\"Vowel\"); break;`.",
    ],
  },
  {
    id: "cse014-lab9-ex9",
    subjectId: "cse014",
    number: 22,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 9",
    sourceRefAr: "معمل 9 · تمرين 9",
    title: "Movie Ticket Pricing by Age",
    titleAr: "حساب سعر تذكرة السينما حسب العمر",
    topic: "Conditionals & Percentage Discounts",
    topicAr: "الشروط وحساب الخصومات",
    prompt:
      "Write a C# program that calculates a movie ticket price (original price `$20`) based on the user's age: children under `12` get a `50%` discount, seniors `65` and older get a `30%` discount, and all others pay full price.",
    promptAr:
      "اكتب برنامج C# يحسب سعر تذكرة سينما (السعر الأصلي `$20`) حسب عمر المستخدم: الأطفال أقل من `12` سنة خصم `50%`، كبار السن `65` فأكثر خصم `30%`، والباقي السعر الكامل.",
    sampleInput: "70",
    expectedOutput: "Ticket price: $14",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int age = Convert.ToInt32(Console.ReadLine());
        double price = 20.0;

        // TODO: Apply 50% discount for age < 12, 30% discount for age >= 65
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int age = Convert.ToInt32(Console.ReadLine());
        double price = 20.0;

        if (age < 12)
            price = price * 0.5;
        else if (age >= 65)
            price = price * 0.7;

        Console.WriteLine("Ticket price: $" + price);
    }
}`,
    walkthroughAr: [
      "خصم `50%` يعني يدفع `price * 0.5` (`$10`)، وخصم `30%` يعني يدفع `price * 0.7` (`$14`).",
      "ركز في حدود المقارنة: تحت `12` يعني `age < 12` (مش `<=`)، و `65` فأكثر يعني `age >= 65`.",
    ],
    walkthroughEn: [
      "Apply `0.5` multiplier for `age < 12`, `0.7` multiplier for `age >= 65`, and keep `$20` otherwise.",
      "For age `70`, `20 * 0.7 = 14` -> `Ticket price: $14`.",
    ],
  },
  {
    id: "cse014-lab9-ex10",
    subjectId: "cse014",
    number: 23,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 10",
    sourceRefAr: "معمل 9 · تمرين 10",
    title: "Inverted Row-Number Triangle (4 4 4 4 / 3 3 3 / 2 2 / 1)",
    titleAr: "مثلث الأرقام المقلوب (4 4 4 4 / 3 3 3 / 2 2 / 1)",
    topic: "Decrementing Nested Loops",
    topicAr: "الحلقات المتداخلة التنازلية",
    prompt:
      "Write a C# program using nested `for` loops to print `4 4 4 4`, `3 3 3`, `2 2`, `1`.",
    promptAr:
      "اكتب برنامج C# باستخدام حلقات `for` متداخلة يطبع النمط المقلوب `4 4 4 4` ثم `3 3 3` ثم `2 2` ثم `1`.",
    expectedOutput: "4 4 4 4\n3 3 3\n2 2\n1",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        // TODO: Outer i = 4 down to 1, inner j = 1..i printing i
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        for (int i = 4; i >= 1; i--)
        {
            for (int j = 1; j <= i; j++)
            {
                if (j > 1) Console.Write(" ");
                Console.Write(i);
            }
            Console.WriteLine();
        }
    }
}`,
    walkthroughAr: [
      "بدل ما نبدأ `i` من `1` لـ `4`، بنعكس اللوب الخارجية: `for (int i = 4; i >= 1; i--)`, وداخل كل صف بنطبع `i` عدد `i` من المرات.",
    ],
    walkthroughEn: [
      "Count outer `i` down from `4` to `1`, printing `i` exactly `i` times per row.",
    ],
  },
  {
    id: "cse014-lab9-ex11",
    subjectId: "cse014",
    number: 24,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 11",
    sourceRefAr: "معمل 9 · تمرين 11",
    title: "2D Array: Sum of Even Values vs. Odd Values",
    titleAr: "مصفوفة ثنائية الأبعاد: مجموع القيم الزوجية ومجموع القيم الفردية",
    topic: "2D Arrays (int[,]) & GetLength(0) / GetLength(1)",
    topicAr: "المصفوفات ثنائية الأبعاد و GetLength",
    prompt:
      "Write a C# program to compute and print the sum of even numbers and the sum of odd numbers in the 2D array `{{3, 8, 2, 4}, {5, 8, 1, 6}, {8, 1, 9, 3}}`.",
    promptAr:
      "اكتب برنامج C# يحسب ويطبع مجموع الأرقام الزوجية ومجموع الأرقام الفردية في المصفوفة ثنائية الأبعاد `{{3, 8, 2, 4}, {5, 8, 1, 6}, {8, 1, 9, 3}}`.",
    expectedOutput: "Even Sum: 36\nOdd Sum: 22",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int[,] arr = { { 3, 8, 2, 4 }, { 5, 8, 1, 6 }, { 8, 1, 9, 3 } };
        int evenSum = 0, oddSum = 0;

        // TODO: Traverse rows GetLength(0) and cols GetLength(1), check arr[r, c] % 2 == 0
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int[,] arr = { { 3, 8, 2, 4 }, { 5, 8, 1, 6 }, { 8, 1, 9, 3 } };
        int evenSum = 0, oddSum = 0;

        for (int r = 0; r < arr.GetLength(0); r++)
        {
            for (int c = 0; c < arr.GetLength(1); c++)
            {
                if (arr[r, c] % 2 == 0)
                    evenSum += arr[r, c];
                else
                    oddSum += arr[r, c];
            }
        }

        Console.WriteLine("Even Sum: " + evenSum);
        Console.WriteLine("Odd Sum: " + oddSum);
    }
}`,
    walkthroughAr: [
      "في الـ **2D Array** (`int[,]`)، عدد الصفوف هو `arr.GetLength(0)` (`3`) وعدد الأعمدة هو `arr.GetLength(1)` (`4`).",
      "القيم الزوجية: `8 + 2 + 4 + 8 + 6 + 8 = 36`.",
      "القيم الفردية: `3 + 5 + 1 + 1 + 9 + 3 = 22`.",
    ],
    walkthroughEn: [
      "Use `arr.GetLength(0)` for rows (`3`) and `arr.GetLength(1)` for columns (`4`).",
      "Even values sum to `8 + 2 + 4 + 8 + 6 + 8 = 36`; odd values sum to `3 + 5 + 1 + 1 + 9 + 3 = 22`.",
    ],
  },
  {
    id: "cse014-lab9-ex12",
    subjectId: "cse014",
    number: 25,
    sourceTag: "lab",
    sourceRef: "Lab 9 · Ex 12",
    sourceRefAr: "معمل 9 · تمرين 12",
    title: "2D Array: Sum of Even-Index vs. Odd-Index Elements",
    titleAr: "مصفوفة ثنائية الأبعاد: مجموع العناصر ذات الفهرس الزوجي والفردي",
    topic: "2D Array Index Parity ((r + c) % 2)",
    topicAr: "فهارس المصفوفة ثنائية الأبعاد (الزوجي والفردي)",
    prompt:
      "Write a C# program to sum elements at even positions (`(r + c) % 2 == 0`) and elements at odd positions (`(r + c) % 2 != 0`) in the 2D array `{{3, 8, 2, 4}, {5, 8, 1, 6}, {8, 1, 9, 3}}`.",
    promptAr:
      "اكتب برنامج C# يحسب مجموع العناصر اللي فهرسها زوجي (`(r + c) % 2 == 0`) ومجموع العناصر اللي فهرسها فردي (`(r + c) % 2 != 0`) في المصفوفة `{{3, 8, 2, 4}, {5, 8, 1, 6}, {8, 1, 9, 3}}`.",
    expectedOutput: "Even-Index Sum: 36\nOdd-Index Sum: 22",
    starterCode: `using System;

class Program
{
    static void Main()
    {
        int[,] arr = { { 3, 8, 2, 4 }, { 5, 8, 1, 6 }, { 8, 1, 9, 3 } };
        int evenIdxSum = 0, oddIdxSum = 0;

        // TODO: Check (r + c) % 2 == 0 instead of arr[r, c] % 2 == 0
    }
}`,
    solutionCode: `using System;

class Program
{
    static void Main()
    {
        int[,] arr = { { 3, 8, 2, 4 }, { 5, 8, 1, 6 }, { 8, 1, 9, 3 } };
        int evenIdxSum = 0, oddIdxSum = 0;

        for (int r = 0; r < arr.GetLength(0); r++)
        {
            for (int c = 0; c < arr.GetLength(1); c++)
            {
                if ((r + c) % 2 == 0)
                    evenIdxSum += arr[r, c];
                else
                    oddIdxSum += arr[r, c];
            }
        }

        Console.WriteLine("Even-Index Sum: " + evenIdxSum);
        Console.WriteLine("Odd-Index Sum: " + oddIdxSum);
    }
}`,
    walkthroughAr: [
      "الفرق الجوهري عن تمرين 11: هنا بنفحص **الفهرس** `(r + c) % 2 == 0` مش قيمة العنصر `arr[r, c]`!",
      "العناصر عند `(r + c)` زوجي: `(0,0)=3`, `(0,2)=2`, `(1,1)=8`, `(1,3)=6`, `(2,0)=8`, `(2,2)=9` -> مجموعهم `36`.",
      "العناصر عند `(r + c)` فردي: `(0,1)=8`, `(0,3)=4`, `(1,0)=5`, `(1,2)=1`, `(2,1)=1`, `(2,3)=3` -> مجموعهم `22`.",
    ],
    walkthroughEn: [
      "Unlike Exercise 11 (which tests element values), here we test the index parity `(r + c) % 2 == 0`.",
      "Even-index cells sum to `3 + 2 + 8 + 6 + 8 + 9 = 36`; odd-index cells sum to `8 + 4 + 5 + 1 + 1 + 3 = 22`.",
    ],
  },

  // =========================================================================
  // LAB 10 OFFICIAL EXERCISES (2)
  // =========================================================================
  {
    id: "cse014-lab10-ex1",
    subjectId: "cse014",
    number: 26,
    sourceTag: "lab",
    sourceRef: "Lab 10 · Ex 1",
    sourceRefAr: "معمل 10 · تمرين 1",
    title: "Method with Multiple Parameters (Name & Age)",
    titleAr: "دالة تستقبل معاملين (الاسم والعمر)",
    topic: "Methods & Multiple Parameters",
    topicAr: "الدوال وتعدد المعاملات",
    prompt:
      "Write a C# method with 2 parameters (`string name`, `int age`) that prints `My name is <name> and I am <age> years old`. Call it from `Main` with `(\"Nada\", 25)`.",
    promptAr:
      "اكتب دالة C# تستقبل معاملين الأول `name` والتاني `age` وتطبع `My name is ... and I am ... years old`، وناديها من `Main` بالقيم `(\"Nada\", 25)`.",
    expectedOutput: "My name is Nada and I am 25 years old",
    starterCode: `using System;

class Program
{
    // TODO: Define static void PrintProfile(string name, int age)

    static void Main()
    {
        // TODO: Call PrintProfile("Nada", 25);
    }
}`,
    solutionCode: `using System;

class Program
{
    static void PrintProfile(string name, int age)
    {
        Console.WriteLine("My name is " + name + " and I am " + age + " years old");
    }

    static void Main()
    {
        PrintProfile("Nada", 25);
    }
}`,
    walkthroughAr: [
      "الدالة بتطبع فقط بدون إرجاع قيمة، فنوعها `static void`.",
      "لازم ترتيب وأنواع الـ **Arguments** وقت الاستدعاء (`\"Nada\"`, `25`) يطابق ترتيب وأنواع الـ **Parameters** (`string name, int age`).",
    ],
    walkthroughEn: [
      "Declare `static void PrintProfile(string name, int age)` and pass arguments in matching order from `Main`.",
    ],
  },
  {
    id: "cse014-lab10-ex2",
    subjectId: "cse014",
    number: 27,
    sourceTag: "lab",
    sourceRef: "Lab 10 · Ex 2",
    sourceRefAr: "معمل 10 · تمرين 2",
    title: "Simple Calculator (+, -, *, /) Using Methods",
    titleAr: "آلة حاسبة بسيطة (+ , - , * , /) باستخدام الدوال",
    topic: "Modular Methods, Return Values & switch",
    topicAr: "الدوال وقيم الإرجاع وجملة switch",
    prompt:
      "Design a simple C# calculator (`+`, `-`, `*`, `/`) using dedicated methods (`Add`, `Subtract`, `Multiply`, `Divide`) that return `double`, guarding against division by zero.",
    promptAr:
      "صمّم آلة حاسبة بسيطة في C# للعمليات (`+`, `-`, `*`, `/`) باستخدام دوال منفصلة (`Add`, `Subtract`, `Multiply`, `Divide`) ترجع `double`، مع حماية القسمة على صفر.",
    sampleInput: "12\n4\n/",
    expectedOutput: "Result: 3",
    starterCode: `using System;

class Program
{
    // TODO: Define Add, Subtract, Multiply, Divide methods returning double

    static void Main()
    {
        double a = Convert.ToDouble(Console.ReadLine());
        double b = Convert.ToDouble(Console.ReadLine());
        char op = Console.ReadLine()[0];

        // TODO: Dispatch using switch(op) and print Result
    }
}`,
    solutionCode: `using System;

class Program
{
    static double Add(double a, double b) { return a + b; }
    static double Subtract(double a, double b) { return a - b; }
    static double Multiply(double a, double b) { return a * b; }
    static double Divide(double a, double b) { return b != 0 ? a / b : 0; }

    static void Main()
    {
        double a = Convert.ToDouble(Console.ReadLine());
        double b = Convert.ToDouble(Console.ReadLine());
        char op = Console.ReadLine()[0];

        double result = 0;
        switch (op)
        {
            case '+': result = Add(a, b); break;
            case '-': result = Subtract(a, b); break;
            case '*': result = Multiply(a, b); break;
            case '/':
                if (b == 0)
                {
                    Console.WriteLine("Cannot divide by zero");
                    return;
                }
                result = Divide(a, b);
                break;
            default:
                Console.WriteLine("Invalid operator");
                return;
        }

        Console.WriteLine("Result: " + result);
    }
}`,
    walkthroughAr: [
      "قسّمنا كل عملية لدالة `static double` مستقلة (مبدأ **Modular Design** في البرمجة الهيكلية).",
      "في `Main` بنستخدم `switch (op)` لاختيار الدالة المناسبة، وبنتأكد إن `b != 0` قبل القسمة.",
    ],
    walkthroughEn: [
      "Encapsulate each operation in its own `static double` helper method.",
      "Dispatch on `op` with `switch` and guard against `b == 0` before calling `Divide`.",
    ],
  },

  // =========================================================================
  // CSE014.PDF CHAPTER 9.10 PRACTICE EXERCISE (1)
  // =========================================================================
  {
    id: "cse014-book-ch9-10",
    subjectId: "cse014",
    number: 28,
    sourceTag: "book",
    sourceRef: "Book · Ch. 9.10",
    sourceRefAr: "الكتاب · فصل 9.10",
    title: "Unsafe PointerSum(int[] arr) with fixed & Pointer Arithmetic",
    titleAr: "دالة PointerSum(int[] arr) لجمع مصفوفة بالمؤشرات و fixed",
    topic: "Ch. 9 Unsafe Pointers, fixed Pinning & *(p + i)",
    topicAr: "الفصل 9: المؤشرات (unsafe) والتثبيت (fixed) وحسابات المؤشرات",
    prompt:
      "Write an `unsafe` C# method `unsafe static int PointerSum(int[] arr)` that pins the managed array using `fixed (int* p = arr)` and computes the sum of all elements using pointer arithmetic `*(p + i)`. Call it on `{ 2, 5, 3, 8 }` and print the result.",
    promptAr:
      "اكتب دالة `unsafe` توقيعها `unsafe static int PointerSum(int[] arr)` تثبّت المصفوفة بـ `fixed (int* p = arr)` وتجمع كل العناصر باستخدام حسابات المؤشرات `*(p + i)`، وناديها على `{ 2, 5, 3, 8 }` واطبع الناتج.",
    expectedOutput: "18",
    starterCode: `using System;

class Program
{
    unsafe static int PointerSum(int[] arr)
    {
        int sum = 0;
        // TODO: Pin arr with fixed (int* p = arr) and sum *(p + i)
        return sum;
    }

    static void Main()
    {
        int[] data = { 2, 5, 3, 8 };
        Console.WriteLine(PointerSum(data));
    }
}`,
    solutionCode: `using System;

class Program
{
    unsafe static int PointerSum(int[] arr)
    {
        int sum = 0;
        fixed (int* p = arr)
        {
            for (int i = 0; i < arr.Length; i++)
            {
                sum += *(p + i);
            }
        }
        return sum;
    }

    static void Main()
    {
        int[] data = { 2, 5, 3, 8 };
        Console.WriteLine(PointerSum(data));
    }
}`,
    walkthroughAr: [
      "أي دالة فيها مؤشرات لازم تاخد الكلمة المفتاحية `unsafe` في تعريفها.",
      "بما إن `int[] arr` مصفوفة مُدارة على الـ **Heap**، لازم نحطها جوه `fixed (int* p = arr)` عشان نمنع الـ **Garbage Collector** إنه يحركها في الذاكرة.",
      "جوه `fixed`: التعبير `*(p + i)` بيجيب العنصر رقم `i` (ممنوع تعديل `p` نفسها زي `p++` جوه `fixed`!). مجموع `{2, 5, 3, 8}` يطلع `18`.",
    ],
    walkthroughEn: [
      "Mark the method `unsafe` so pointer types (`int*`) and dereferencing (`*`) compile.",
      "Pin the managed array with `fixed (int* p = arr)` so the Garbage Collector cannot relocate it.",
      "Accumulate `*(p + i)` (never mutate `p` directly inside `fixed`). For `{ 2, 5, 3, 8 }`, returns `18`.",
    ],
  },
];
