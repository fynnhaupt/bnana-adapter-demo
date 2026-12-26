-- Stands in for the server of AmericasM in one Lua VM. `game.ts` starts it.
--
-- It has only the functions that the script uses. One that is missing here fails the test with its name,
-- also when the script catches the error: add it then, as AmericasM documents it.

fake = {}

-- What the tests look at.
local printed = {}
local problems = {}

local function fail(problem)
  problems[#problems + 1] = problem
  error(problem, 3)
end

function print(...)
  local parts = table.pack(...)
  for index = 1, parts.n do
    parts[index] = tostring(parts[index])
  end
  printed[#printed + 1] = table.concat(parts, '\t')
end

--------------------------------------------------------------------------------
-- For `game.ts`

function fake.start(resourceName)
  function GetCurrentResourceName()
    return resourceName
  end

  -- Functions of the game begin with a capital letter. One that isn't here is missing in the fake, or
  -- belongs to the client.
  setmetatable(_G, {
    __index = function(_, name)
      if type(name) == 'string' and name:find('^%u') then
        fail('There is no ' .. name .. ' on the server of the fake game')
      end
    end
  })
end

function fake.run(file, code)
  assert(load(code, '@' .. file, 't'))()
end

function fake.getPrinted()
  return printed
end

function fake.getProblems()
  return problems
end
