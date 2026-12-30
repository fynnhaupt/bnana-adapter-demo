-- Stands in for the server of AmericasM in one Lua VM, and for `bnana-phone-data`. `game.ts` starts it and
-- tells it when time passes.
--
-- It has only the functions that the script uses. One that is missing here fails the test with its name,
-- also when the script catches the error: add it then, as AmericasM documents it.

fake = {}

local DATA = 'bnana-phone-data'
local START = 1700000000 -- s

local now = 0 -- ms
local threads = {}
local commands = {}
local handlers = {}
local players = {}
local vehicles = {}
local lastNetId = 100

-- What `bnana-phone-data` knows. It forgets who has registered when it restarts.
local isDataRunning = true
local providers = {}
local numbers = {}
local lastNumber = 999

-- What the tests set.
local world = {}
local settings = {
  -- So long `findNumber` waits, as for a database.
  findNumberTakes = 0,
  -- So long the server needs to make a vehicle. Below 0 it refuses them all.
  vehicleTakes = 40,
  -- What the game of a player answers about free room: `free` is 5 m ahead, `none`, `far` is too far away,
  -- and `silent` is no answer.
  room = 'free',
  pushFails = false,
  -- Without it there is no forecast, not even the weather of now.
  controlsWeather = true,
  -- The net id of a vehicle whose engine a script has turned off.
  stoppedVehicle = nil
}
local convars = {}

-- What the tests look at.
local printed = {}
local problems = {}
local pushed = {}
local mails = {}
local results = {}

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
-- Time

local toTime = os.time

function os.time(date)
  return date and toTime(date) or START + now // 1000
end

function CreateThread(run)
  threads[#threads + 1] = { routine = coroutine.create(run), at = now }
end

function Wait(ms)
  coroutine.yield(ms)
end

local function runThreads()
  local due = threads
  threads = {}
  for _, thread in ipairs(due) do
    if thread.at <= now then
      local isFine, result = coroutine.resume(thread.routine)
      if not isFine then
        problems[#problems + 1] = tostring(result)
      end
      thread.at = now + (result or 0)
    end
    if coroutine.status(thread.routine) ~= 'dead' then
      threads[#threads + 1] = thread
    end
  end
end

--------------------------------------------------------------------------------
-- Events, commands and convars

function AddEventHandler(name, handler)
  handlers[name] = handlers[name] or {}
  table.insert(handlers[name], handler)
end

function RegisterNetEvent() end

local function hearFrom(id, name, ...)
  source = id
  for _, handler in ipairs(handlers[name] or {}) do
    handler(...)
  end
  source = nil
end

--- The client script has its own tests. Here its answer comes with the next tick.
function TriggerClientEvent(name, id, question, heading)
  if name ~= 'bnana-phone-adapter-demo:findRoom' then
    fail('No client knows the event ' .. name)
  end
  if settings.room == 'silent' then
    return
  end
  CreateThread(function()
    local player = players[id]
    local distance = settings.room == 'far' and 500 or 5
    local answer = 'bnana-phone-adapter-demo:roomFound'
    if settings.room == 'none' or player == nil or player.x == nil then
      hearFrom(id, answer, question)
    else
      -- Somebody else has no say in it.
      hearFrom(id + 1, answer, question, player.x, player.y, player.z)
      hearFrom(
        id,
        answer,
        question,
        player.x - math.sin(heading) * distance,
        player.y + math.cos(heading) * distance,
        player.z
      )
    end
  end)
end

function RegisterCommand(name, handler)
  commands[name] = handler
end

function GetConvar(name, default)
  return convars[name] or default
end

--------------------------------------------------------------------------------
-- Players and the world

function GetPlayers()
  local ids = {}
  for id in pairs(players) do
    ids[#ids + 1] = tostring(id)
  end
  return ids
end

function GetPlayerIdentifierByType(id, kind)
  local player = players[id]
  if player ~= nil and (kind == 'cta' or kind == 'license') then
    return kind .. ':' .. player.account
  end
end

function GetPlayerName(id)
  return players[id] and players[id].name or 'Player ' .. id
end

function GetPlayerCoords(id)
  local player = players[id]
  if player ~= nil then
    return player.x, player.y, player.z
  end
end

function GetPlayerHeading(id)
  return players[id] and players[id].heading
end

function GetPlayerRoutingBucket(id)
  return players[id] and players[id].bucket or 0
end

function GetPlayerVehicle(id)
  local player = players[id]
  if player == nil or player.netId == nil then
    return 0, -1
  end
  return player.netId, player.seat
end

function GetWorldTime()
  return world.hour, world.minute, world.hour and 0, world.isFrozen
end

function GetWorldWeather()
  return world.weather
end

-- The names that `SetWorldWeather` takes. Those of the game can also have the ending of a season.
local WEATHERS = {}
for name in
  ([[EXTRASUNNY CLEAR CLOUDS OVERCAST RAIN THUNDER CLEARING FOGGY SMOG SNOWLIGHT AM_CLEAR AM_SUNNY AM_MIXED
  AM_CLOUDS AM_OVERCAST AM_DRIZZLE AM_SHOWER AM_RAIN AM_HEAVYRAIN AM_FOG AM_VERYFOGGY AM_PATCHYMIST AM_THUNDER
  AM_THUNDER_STORM AM_THUNDER_LIGHTNING AM_TROPICAL_STORM AM_HURRICANE]]):gmatch('%S+')
do
  WEATHERS[name] = true
  if name:find('^AM_') then
    for _, season in ipairs({ '_SP', '_SU', '_AU', '_W' }) do
      WEATHERS[name .. season] = true
    end
  end
end

local GAME_SPEED = 30 -- game seconds in a second
local MAX_PLAN_STEPS = 48
local MAX_PLAN_HOURS = 168

-- The running plan, whose first step is the weather of now, and the game seconds that one has left.
local plan
local planLeft = 0
-- What a script has set. It counts from the next tick on.
local newPlan

local function setPlan(steps)
  plan = steps[1] and steps
  if plan then
    planLeft = plan[1].hours * 3600
    world.weather = plan[1].weather
  end
end

function SetWeatherPlan(steps)
  steps = steps or {}
  -- An entry without the list around it must not end the plan.
  if #steps > MAX_PLAN_STEPS or (#steps == 0 and next(steps) ~= nil) then
    return false
  end
  local taken = {}
  local total = 0
  for index, step in ipairs(steps) do
    local isFine = type(step.weather) == 'string'
      and WEATHERS[step.weather:upper()]
      and type(step.hours) == 'number'
      and step.hours > 0
    if not isFine then
      return false
    end
    total = total + step.hours
    taken[index] = { weather = step.weather:upper(), hours = step.hours }
  end
  if total > MAX_PLAN_HOURS then
    return false
  end
  newPlan = taken
  return true
end

local function runPlan(ms)
  if plan and not world.isFrozen then
    planLeft = planLeft - ms / 1000 * GAME_SPEED
    while planLeft <= 0 and #plan > 1 do
      table.remove(plan, 1)
      planLeft = planLeft + plan[1].hours * 3600
      world.weather = plan[1].weather
    end
    -- The last weather stays after its hours.
    planLeft = math.max(planLeft, 0)
  end
  if newPlan then
    setPlan(newPlan)
    newPlan = nil
  end
end

--- In hours, to the hundredth, as AmericasM rounds them.
local function toHours(seconds)
  return math.floor(seconds / 36 + 0.5) / 100
end

function GetWeatherForecast(...)
  if select('#', ...) > 0 then
    fail('The fake game only has the whole forecast')
  end
  if world.weather == nil or not settings.controlsWeather then
    return nil
  end
  if plan == nil then
    return { { weather = world.weather, startsIn = 0 } }
  end
  local list = {}
  local start = 0
  for index, step in ipairs(plan) do
    local seconds = index == 1 and planLeft or step.hours * 3600
    list[index] = { weather = step.weather, startsIn = toHours(start), hours = toHours(seconds) }
    start = start + seconds
  end
  return list
end

function SpawnServerVehicle(model, x, y, z, heading, options)
  lastNetId = lastNetId + 1
  vehicles[lastNetId] = {
    model = model,
    pos = { x = x, y = y, z = z },
    heading = heading,
    options = options,
    readyAt = settings.vehicleTakes >= 0 and now + settings.vehicleTakes or nil
  }
  return lastNetId
end

function GetSpawnedVehicleState(netId)
  local vehicle = vehicles[netId]
  if vehicle ~= nil and vehicle.readyAt ~= nil and vehicle.readyAt <= now then
    return { pos = vehicle.pos, bucket = vehicle.options.routing_bucket, seats = {} }
  end
end

--- Any vehicle of the city has one, also those that no script made.
function GetVehicleState(netId)
  return { engine_on = netId ~= settings.stoppedVehicle, occupants = {} }
end

function DeleteServerVehicle(netId)
  local isThere = vehicles[netId] ~= nil
  vehicles[netId] = nil
  return isThere
end

--------------------------------------------------------------------------------
-- `bnana-phone-data`

-- What goes to another resource is copied. Functions can be called over there.
local function copy(value)
  if type(value) ~= 'table' then
    return value
  end
  local result = {}
  for key, item in pairs(value) do
    result[key] = copy(item)
  end
  return result
end

local function getDigits(number)
  return (number:gsub('%D', ''))
end

local data = {}

function data.provide(domain, provider)
  assert(provider.contract == 1, 'Another version of the contract')
  providers[domain] = copy(provider)
  return true
end

function data.provideIdentity(provider)
  return data.provide('identity', provider)
end

function data.getNumber(characterId)
  if numbers[characterId] == nil then
    lastNumber = lastNumber + 1
    numbers[characterId] = '555-' .. lastNumber
  end
  return numbers[characterId]
end

local function toPlayer(id)
  local identity = providers.identity.load(id)
  return identity
    and { source = id, characterId = identity.characterId, number = identity.number }
end

function data.findPlayer(characterId)
  for id in pairs(players) do
    local player = toPlayer(id)
    if player ~= nil and player.characterId == characterId then
      return player
    end
  end
end

function data.findNumber(number)
  if settings.findNumberTakes > 0 then
    Wait(settings.findNumberTakes)
  end
  for characterId, own in pairs(numbers) do
    if getDigits(own) == getDigits(number) then
      return { characterId = characterId, player = data.findPlayer(characterId) }
    end
  end
end

function data.push(domain, target, event, news)
  if settings.pushFails then
    error('the phone is broken')
  end
  pushed[#pushed + 1] = { domain = domain, target = target, event = event, data = news }
  return true
end

function data.sendMail(characterId, mail)
  mails[#mails + 1] = { characterId = characterId, mail = mail }
  return { ok = true, data = { id = 'mail-' .. #mails } }
end

function GetResourceState(name)
  return name == DATA and isDataRunning and 'started' or 'missing'
end

exports = setmetatable({}, {
  __index = function(_, resource)
    if resource ~= DATA then
      return fail('There is no resource "' .. tostring(resource) .. '" with exports')
    end
    return setmetatable({}, {
      __index = function(_, name)
        return function(...)
          if not isDataRunning then
            error("resource '" .. DATA .. "' is not loaded")
          end
          local run = data[name] or fail('There is no export ' .. DATA .. ':' .. name)
          return copy(run(table.unpack(copy({ ... }), 1, select('#', ...))))
        end
      end
    })
  end
})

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

function fake.tick(ms)
  now = now + ms
  runPlan(ms)
  runThreads()
end

function fake.connect(id, player)
  players[id] = player
end

function fake.disconnect(id)
  players[id] = nil
end

function fake.setPlayer(id, name, value)
  players[id][name] = value
end

--- A weather in it ends the plan, as `SetWorldWeather` does.
function fake.setWorld(state)
  local weather = world.weather
  world = state
  if state.weather then
    plan = nil
  else
    world.weather = plan and weather
  end
end

--- As when another script plans the weather.
function fake.planWeather(steps)
  assert(SetWeatherPlan(steps), 'AmericasM would not take this plan')
end

function fake.set(name, value)
  settings[name] = value
end

function fake.setConvar(name, value)
  convars[name] = value
end

function fake.moveVehicle(netId, x, y, z)
  vehicles[netId].pos = { x = x, y = y, z = z }
end

--- As when another script deletes it.
function fake.removeVehicle(netId)
  vehicles[netId] = nil
end

function fake.stopData()
  isDataRunning = false
  providers = {}
end

--- The restart of any resource, of which each one hears.
function fake.startResource(name)
  if name == DATA then
    isDataRunning = true
  end
  for _, handler in ipairs(handlers.onResourceStart or {}) do
    handler(name)
  end
end

function fake.identify(id)
  return copy(providers.identity.load(id))
end

--- As core asks through `bnana-phone-data`: without an action it is `load`. In a thread, as it can wait.
function fake.request(key, id, domain, action, payload, requestId)
  local provider = providers[domain] or error('Nobody provides ' .. domain)
  local run = action == nil and provider.load or provider.actions[action]
  CreateThread(function()
    local isFine, result = pcall(run, toPlayer(id), payload, requestId)
    results[key] = { isFine = isFine, result = isFine and copy(result) or tostring(result) }
  end)
end

function fake.getResult(key)
  return results[key]
end

function fake.command(from, name, args)
  local handler = commands[name] or fail('There is no command ' .. name)
  handler(from, args, name .. ' ' .. table.concat(args, ' '))
end

function fake.getProviders()
  local names = {}
  for name in pairs(providers) do
    names[#names + 1] = name
  end
  table.sort(names)
  return names
end

function fake.getVehicles()
  local list = {}
  for netId, vehicle in pairs(vehicles) do
    list[#list + 1] = { netId = netId, model = vehicle.model, pos = vehicle.pos, options = vehicle.options }
  end
  return list
end

function fake.getPrinted()
  return printed
end

function fake.getPushed()
  return pushed
end

function fake.getMails()
  return mails
end

function fake.getProblems()
  return problems
end
