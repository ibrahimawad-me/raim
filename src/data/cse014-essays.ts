export interface CodingEssayItem {
  id: string;
  subjectId: string;
  number: number;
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
  {
    id: "cse014-essay-01",
    subjectId: "cse014",
    number: 1,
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
];
